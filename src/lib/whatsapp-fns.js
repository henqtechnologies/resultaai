import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { assertOrgAccess, pageItems } from "@/lib/ops.server";
import {
    chaveConfigurada,
    decryptSecret,
    encryptSecret,
    enviarTemplate,
    testarConexao,
} from "@/lib/whatsapp.server";

function mascarar(canal) {
    return {
        id: canal.id,
        phone_number_id: canal.phone_number_id,
        waba_id: canal.waba_id || "",
        display_phone_number: canal.display_phone_number || "",
        verified_name: canal.verified_name || "",
        status: canal.status || "desconectado",
        conectado_em: canal.conectado_em || "",
        ultimo_erro: canal.ultimo_erro || "",
        templates: canal.templates || [],
        tem_token: !!canal.access_token_encrypted,
        tem_app_secret: !!canal.app_secret_encrypted,
        tem_verify_token: !!canal.verify_token_encrypted,
    };
}

async function carregarCanal(client, organizationId) {
    const rows = await pageItems(
        await client.entities.WhatsAppChannel.filter({ organization_id: organizationId }, { limit: 1 })
    );
    return rows[0] || null;
}

export const getWhatsAppChannel = createServerFn({ method: "GET" })
    .middleware([requireUser])
    .validator(z.object({ organization_id: z.string().min(1) }))
    .handler(async ({ data, context }) => {
        assertOrgAccess(context.user, data.organization_id);
        const client = context.getBase44().asServiceRole;
        const canal = await carregarCanal(client, data.organization_id);
        return {
            chave_ok: chaveConfigurada(),
            configurado: !!canal,
            canal: canal ? mascarar(canal) : null,
        };
    });

export const saveWhatsAppChannel = createServerFn({ method: "POST" })
    .middleware([requireUser])
    .validator(
        z.object({
            organization_id: z.string().min(1),
            phone_number_id: z.string().min(3).max(64),
            waba_id: z.string().max(64).optional(),
            access_token: z.string().min(10).max(4096),
            app_secret: z.string().min(10).max(512),
        })
    )
    .handler(async ({ data, context }) => {
        assertOrgAccess(context.user, data.organization_id);
        const client = context.getBase44().asServiceRole;

        const teste = await testarConexao(data.phone_number_id.trim(), data.access_token.trim());
        if (!teste.ok) {
            return { ok: false, erro: teste.erro || "Não foi possível validar as credenciais no Meta" };
        }

        const verifyToken = crypto.randomUUID().replace(/-/g, "");
        const existente = await carregarCanal(client, data.organization_id);
        const payload = {
            organization_id: data.organization_id,
            phone_number_id: data.phone_number_id.trim(),
            waba_id: (data.waba_id || "").trim(),
            display_phone_number: teste.display_phone_number || "",
            verified_name: teste.verified_name || "",
            status: "conectado",
            ultimo_erro: "",
            access_token_encrypted: await encryptSecret(data.access_token.trim()),
            app_secret_encrypted: await encryptSecret(data.app_secret.trim()),
            verify_token_encrypted: await encryptSecret(verifyToken),
            conectado_em: new Date().toISOString(),
            templates: existente?.templates || [],
        };

        const canal = existente
            ? await client.entities.WhatsAppChannel.update(existente.id, payload)
            : await client.entities.WhatsAppChannel.create(payload);

        await client.entities.ActionLog.create({
            organization_id: data.organization_id,
            agente: context.user.full_name || "gestor",
            acao: "conectar_whatsapp",
            entrada: JSON.stringify({ phone_number_id: payload.phone_number_id }),
            saida: JSON.stringify({ status: "conectado" }),
            data: new Date().toISOString(),
        });

        return {
            ok: true,
            verify_token: verifyToken,
            canal: mascarar(canal),
            display_phone_number: payload.display_phone_number,
            verified_name: payload.verified_name,
        };
    });

export const regenerateWhatsAppVerifyToken = createServerFn({ method: "POST" })
    .middleware([requireUser])
    .validator(z.object({ organization_id: z.string().min(1) }))
    .handler(async ({ data, context }) => {
        assertOrgAccess(context.user, data.organization_id);
        const client = context.getBase44().asServiceRole;
        const canal = await carregarCanal(client, data.organization_id);
        if (!canal) throw Object.assign(new Error("Nenhum canal conectado"), { status: 404 });
        const verifyToken = crypto.randomUUID().replace(/-/g, "");
        await client.entities.WhatsAppChannel.update(canal.id, {
            verify_token_encrypted: await encryptSecret(verifyToken),
        });
        return { ok: true, verify_token: verifyToken };
    });

export const saveWhatsAppTemplates = createServerFn({ method: "POST" })
    .middleware([requireUser])
    .validator(
        z.object({
            organization_id: z.string().min(1),
            templates: z
                .array(
                    z.object({
                        nome: z.string().min(1).max(120),
                        idioma: z.string().min(2).max(10),
                        categoria: z.string().max(40).optional(),
                    })
                )
                .max(50),
        })
    )
    .handler(async ({ data, context }) => {
        assertOrgAccess(context.user, data.organization_id);
        const client = context.getBase44().asServiceRole;
        const canal = await carregarCanal(client, data.organization_id);
        if (!canal) throw Object.assign(new Error("Conecte o número antes de cadastrar templates"), { status: 400 });
        const atualizado = await client.entities.WhatsAppChannel.update(canal.id, { templates: data.templates });
        return { ok: true, templates: atualizado.templates || [] };
    });

export const disconnectWhatsApp = createServerFn({ method: "POST" })
    .middleware([requireUser])
    .validator(z.object({ organization_id: z.string().min(1) }))
    .handler(async ({ data, context }) => {
        assertOrgAccess(context.user, data.organization_id);
        const client = context.getBase44().asServiceRole;
        const canal = await carregarCanal(client, data.organization_id);
        if (canal) {
            await client.entities.WhatsAppChannel.delete(canal.id);
            await client.entities.ActionLog.create({
                organization_id: data.organization_id,
                agente: context.user.full_name || "gestor",
                acao: "desconectar_whatsapp",
                entrada: JSON.stringify({ phone_number_id: canal.phone_number_id }),
                saida: JSON.stringify({ status: "desconectado" }),
                data: new Date().toISOString(),
            });
        }
        return { ok: true };
    });

export const sendWhatsAppTemplate = createServerFn({ method: "POST" })
    .middleware([requireUser])
    .validator(
        z.object({
            organization_id: z.string().min(1),
            conversation_id: z.string().min(1),
            template_name: z.string().min(1).max(120),
            language: z.string().min(2).max(10),
            parametros: z.array(z.string().max(200)).max(5).optional(),
        })
    )
    .handler(async ({ data, context }) => {
        assertOrgAccess(context.user, data.organization_id);
        const client = context.getBase44().asServiceRole;
        const canal = await carregarCanal(client, data.organization_id);
        if (!canal) throw Object.assign(new Error("Nenhum número conectado"), { status: 400 });

        const conversa = await client.entities.Conversation.get(data.conversation_id);
        if (conversa.organization_id !== data.organization_id) {
            throw Object.assign(new Error("Conversa de outra empresa"), { status: 403 });
        }
        const contato = await client.entities.Contact.get(conversa.contact_id);
        const telefone = contato?.telefone;
        if (!telefone) throw Object.assign(new Error("Contato sem telefone"), { status: 400 });

        const envio = await enviarTemplate(canal, telefone, data.template_name, data.language, data.parametros || []);
        if (!envio.ok) throw Object.assign(new Error(envio.erro || "Falha ao enviar template"), { status: 400 });

        await client.entities.Message.create({
            organization_id: data.organization_id,
            conversation_id: data.conversation_id,
            remetente: "humano",
            conteudo: `Template aprovado "${data.template_name}" enviado para reabrir a conversa.`,
            data_hora: new Date().toISOString(),
            idempotency_key: envio.id || "",
        });

        await client.entities.Conversation.update(data.conversation_id, {
            ultima_mensagem: `Template "${data.template_name}" enviado`,
            ultima_interacao: new Date().toISOString(),
        });

        await client.entities.ActionLog.create({
            organization_id: data.organization_id,
            agente: context.user.full_name || "operador",
            acao: "enviar_template_whatsapp",
            entrada: JSON.stringify({ conversation_id: data.conversation_id, template: data.template_name }),
            saida: JSON.stringify({ message_id: envio.id }),
            data: new Date().toISOString(),
        });

        return { ok: true, message_id: envio.id };
    });

export const checkWhatsAppCredentials = createServerFn({ method: "POST" })
    .middleware([requireUser])
    .validator(z.object({ organization_id: z.string().min(1) }))
    .handler(async ({ data, context }) => {
        assertOrgAccess(context.user, data.organization_id);
        const client = context.getBase44().asServiceRole;
        const canal = await carregarCanal(client, data.organization_id);
        if (!canal) return { ok: false, erro: "Nenhum canal conectado" };
        const token = await decryptSecret(canal.access_token_encrypted);
        if (!token) return { ok: false, erro: "Credenciais ilegíveis. Conecte o número novamente." };
        const teste = await testarConexao(canal.phone_number_id, token);
        if (!teste.ok) return { ok: false, erro: teste.erro };
        await client.entities.WhatsAppChannel.update(canal.id, {
            status: "conectado",
            ultimo_erro: "",
            display_phone_number: teste.display_phone_number || canal.display_phone_number,
            verified_name: teste.verified_name || canal.verified_name,
        });
        return { ok: true, display_phone_number: teste.display_phone_number, verified_name: teste.verified_name };
    });