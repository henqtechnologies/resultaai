import { createFileRoute } from "@tanstack/react-router";
import {
    buscarCanalPorNumero,
    buscarCanalPorVerifyToken,
    decryptSecret,
    processarWebhook,
    verifySignature,
} from "@/lib/whatsapp.server";

/**
 * Webhook oficial do WhatsApp Cloud API.
 * GET  — verificação do endpoint pelo Meta (hub.challenge + token da empresa).
 * POST — mensagens recebidas: identifica a empresa pelo número de destino,
 *        grava contato/conversa/mensagem, aciona o agente e responde pela API.
 */
export const Route = createFileRoute("/api/whatsapp_webhook")({
    server: {
        handlers: {
            GET: async ({ request, context }) => {
                const url = new URL(request.url);
                const mode = url.searchParams.get("hub.mode");
                const token = url.searchParams.get("hub.verify_token");
                const challenge = url.searchParams.get("hub.challenge") || "";
                if (mode !== "subscribe" || !token) return new Response("Bad Request", { status: 400 });
                const client = context.getBase44().asServiceRole;
                const canal = await buscarCanalPorVerifyToken(client, token);
                if (!canal) return new Response("Forbidden", { status: 403 });
                return new Response(challenge, { status: 200, headers: { "Content-Type": "text/plain" } });
            },

            POST: async ({ request, context }) => {
                const raw = await request.text();
                let body;
                try {
                    body = JSON.parse(raw);
                } catch {
                    return Response.json({ ok: false, erro: "JSON inválido" }, { status: 400 });
                }

                const phoneNumberId = body?.entry?.[0]?.changes?.[0]?.value?.metadata?.phone_number_id;
                if (!phoneNumberId) return Response.json({ ok: true, ignorado: true });

                const client = context.getBase44().asServiceRole;
                const canal = await buscarCanalPorNumero(client, phoneNumberId);
                if (!canal) return Response.json({ ok: true, ignorado: true, motivo: "numero_sem_empresa" });

                const appSecret = await decryptSecret(canal.app_secret_encrypted);
                const assinatura = request.headers.get("x-hub-signature-256");
                const valida = await verifySignature(raw, assinatura, appSecret);
                if (!valida) {
                    await client.entities.ActionLog.create({
                        organization_id: canal.organization_id,
                        agente: "whatsapp",
                        acao: "webhook_assinatura_invalida",
                        entrada: JSON.stringify({ phone_number_id: phoneNumberId }),
                        saida: JSON.stringify({ assinatura: assinatura ? "presente" : "ausente" }),
                        data: new Date().toISOString(),
                    });
                    return new Response("Assinatura inválida", { status: 401 });
                }

                try {
                    const resultados = await processarWebhook(client, body);
                    return Response.json({ ok: true, resultados });
                } catch (error) {
                    await client.entities.ActionLog.create({
                        organization_id: canal.organization_id,
                        agente: "whatsapp",
                        acao: "erro_integracao",
                        entrada: JSON.stringify({ phone_number_id: phoneNumberId }),
                        saida: JSON.stringify({ erro: String(error?.message || error).slice(0, 300) }),
                        data: new Date().toISOString(),
                    });
                    return Response.json({ ok: false, erro: "Falha ao processar o evento" }, { status: 500 });
                }
            },
        },
    },
});