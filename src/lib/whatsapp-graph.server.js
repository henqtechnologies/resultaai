import { decryptSecret } from "@/lib/crypto.server";

const GRAPH_VERSION = "v22.0";
const GRAPH = `https://graph.facebook.com/${GRAPH_VERSION}`;

export async function testarConexao(phoneNumberId, accessToken) {
    try {
        const response = await fetch(`${GRAPH}/${phoneNumberId}?fields=display_phone_number,verified_name,quality_rating`, {
            headers: { Authorization: `Bearer ${accessToken}` },
        });
        const json = await response.json().catch(() => ({}));
        if (!response.ok) {
            return { ok: false, erro: json?.error?.message || `Erro ${response.status}` };
        }
        return {
            ok: true,
            display_phone_number: json.display_phone_number || "",
            verified_name: json.verified_name || "",
            qualidade: json.quality_rating || "",
        };
    } catch (error) {
        return { ok: false, erro: error?.message || "Falha de rede" };
    }
}

async function graphSend(channel, payload) {
    const token = await decryptSecret(channel.access_token_encrypted);
    if (!token) return { ok: false, erro: "Token de acesso ausente ou ilegível" };
    try {
        const response = await fetch(`${GRAPH}/${channel.phone_number_id}/messages`, {
            method: "POST",
            headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
            body: JSON.stringify({ messaging_product: "whatsapp", ...payload }),
        });
        const json = await response.json().catch(() => ({}));
        if (!response.ok) {
            return { ok: false, erro: json?.error?.message || `Erro ${response.status}` };
        }
        return { ok: true, id: json?.messages?.[0]?.id || "" };
    } catch (error) {
        return { ok: false, erro: error?.message || "Falha de rede" };
    }
}

export function enviarTexto(channel, to, body) {
    return graphSend(channel, { recipient_type: "individual", to, type: "text", text: { preview_url: false, body } });
}

export function enviarTemplate(channel, to, nome, idioma, parametros = []) {
    const template = { name: nome, language: { code: idioma } };
    if (parametros.length) {
        template.components = [
            { type: "body", parameters: parametros.map((valor) => ({ type: "text", text: valor })) },
        ];
    }
    return graphSend(channel, { recipient_type: "individual", to, type: "template", template });
}