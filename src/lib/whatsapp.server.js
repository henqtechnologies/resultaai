import { pageItems } from "@/lib/page-items";
import { decryptSecret } from "@/lib/crypto.server";
import { enviarTexto } from "@/lib/whatsapp-graph.server";
import { receberMensagem, responderConversa } from "@/lib/agent.server";

export { encryptSecret, decryptSecret, verifySignature, chaveConfigurada } from "@/lib/crypto.server";
export { enviarTexto, enviarTemplate, testarConexao } from "@/lib/whatsapp-graph.server";

export async function buscarCanalPorNumero(client, phoneNumberId) {
    const rows = await pageItems(
        await client.entities.WhatsAppChannel.filter({ phone_number_id: phoneNumberId }, { limit: 1 })
    );
    return rows[0] || null;
}

export async function buscarCanalPorVerifyToken(client, token) {
    if (!token) return null;
    const canais = await pageItems(await client.entities.WhatsAppChannel.list({ limit: 100 }));
    for (const canal of canais) {
        const stored = await decryptSecret(canal.verify_token_encrypted);
        if (stored && stored === token) return canal;
    }
    return null;
}

export async function registrarFalha(client, channel, erro) {
    await client.entities.WhatsAppChannel.update(channel.id, {
        status: "erro",
        ultimo_erro: String(erro || "Erro desconhecido").slice(0, 300),
    });
    await client.entities.ActionLog.create({
        organization_id: channel.organization_id,
        agente: "whatsapp",
        acao: "erro_integracao",
        entrada: JSON.stringify({ canal: channel.phone_number_id }),
        saida: JSON.stringify({ erro: String(erro || "").slice(0, 300) }),
        data: new Date().toISOString(),
    });
}

/**
 * Processa um evento do WhatsApp Cloud API: identifica a empresa pelo número de
 * destino, grava contato/conversa/mensagem, aciona o agente e devolve a resposta
 * pela própria API.
 */
export async function processarWebhook(client, body) {
    const resultados = [];
    for (const entry of body?.entry || []) {
        for (const change of entry.changes || []) {
            const value = change.value || {};
            const phoneNumberId = value.metadata?.phone_number_id;
            if (!phoneNumberId) continue;
            const canal = await buscarCanalPorNumero(client, phoneNumberId);
            if (!canal) {
                resultados.push({ ignorado: true, motivo: "numero_sem_empresa", phone_number_id: phoneNumberId });
                continue;
            }

            const nomePerfil = value.contacts?.[0]?.profile?.name || "";

            for (const mensagem of value.messages || []) {
                const from = mensagem.from;
                const texto = mensagem.text?.body || mensagem.button?.text || mensagem.interactive?.button_reply?.title || "";
                if (!from || !texto) continue;

                const duplicadas = await pageItems(
                    await client.entities.Message.filter(
                        { organization_id: canal.organization_id, idempotency_key: mensagem.id },
                        { limit: 1 }
                    )
                );
                if (duplicadas.length) {
                    resultados.push({ duplicado: true, wa_message_id: mensagem.id });
                    continue;
                }

                const contatos = await pageItems(
                    await client.entities.Contact.filter(
                        { organization_id: canal.organization_id, telefone: from },
                        { limit: 1 }
                    )
                );
                const contato =
                    contatos[0] ||
                    (await client.entities.Contact.create({
                        organization_id: canal.organization_id,
                        nome: nomePerfil || from,
                        telefone: from,
                        origem: "whatsapp",
                        status: "novo",
                    }));

                const agentUser = {
                    role: "admin",
                    full_name: "Agente WhatsApp",
                    organization_id: canal.organization_id,
                };

                const recebida = await receberMensagem(client, agentUser, {
                    organization_id: canal.organization_id,
                    contact_id: contato.id,
                    conteudo: texto,
                    canal: "whatsapp",
                    idempotency_key: mensagem.id,
                });

                const resposta = await responderConversa(client, agentUser, {
                    organization_id: canal.organization_id,
                    conversation_id: recebida.conversation_id,
                });

                let envio = null;
                if (resposta.respondido !== false && !resposta.sugestao && resposta.resposta) {
                    envio = await enviarTexto(canal, from, resposta.resposta);
                    if (!envio.ok) await registrarFalha(client, canal, envio.erro);
                    else if (canal.status === "erro") {
                        await client.entities.WhatsAppChannel.update(canal.id, { status: "conectado", ultimo_erro: "" });
                    }
                }

                resultados.push({
                    conversation_id: recebida.conversation_id,
                    respondido: resposta.respondido !== false,
                    enviado: envio?.ok || false,
                    erro: envio?.erro || null,
                });
            }
        }
    }
    return resultados;
}