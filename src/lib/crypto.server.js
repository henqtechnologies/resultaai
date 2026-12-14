import { secrets } from "base44:runtime";

function toBase64(bytes) {
    let binary = "";
    bytes.forEach((byte) => {
        binary += String.fromCharCode(byte);
    });
    return btoa(binary);
}

function fromBase64(value) {
    return Uint8Array.from(atob(value), (char) => char.charCodeAt(0));
}

export function chaveConfigurada() {
    return !!secrets.get("WHATSAPP_ENCRYPTION_KEY");
}

async function getKey() {
    const raw = secrets.get("WHATSAPP_ENCRYPTION_KEY");
    if (!raw) return null;
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(raw));
    return crypto.subtle.importKey("raw", digest, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}

export async function encryptSecret(plain) {
    if (!plain) return "";
    const key = await getKey();
    if (!key) {
        throw Object.assign(new Error("Chave de criptografia não configurada no app (WHATSAPP_ENCRYPTION_KEY)"), {
            status: 500,
        });
    }
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(plain));
    return `v1:${toBase64(iv)}:${toBase64(new Uint8Array(cipher))}`;
}

export async function decryptSecret(value) {
    if (!value) return "";
    const key = await getKey();
    if (!key) return "";
    const [version, ivB64, cipherB64] = String(value).split(":");
    if (version !== "v1" || !ivB64 || !cipherB64) return "";
    try {
        const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64(ivB64) }, key, fromBase64(cipherB64));
        return new TextDecoder().decode(plain);
    } catch {
        return "";
    }
}

export async function verifySignature(rawBody, header, appSecret) {
    if (!header || !appSecret) return false;
    const received = String(header).replace("sha256=", "").trim();
    const key = await crypto.subtle.importKey(
        "raw",
        new TextEncoder().encode(appSecret),
        { name: "HMAC", hash: "SHA-256" },
        false,
        ["sign"]
    );
    const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(rawBody));
    const expected = Array.from(new Uint8Array(signature))
        .map((byte) => byte.toString(16).padStart(2, "0"))
        .join("");
    return expected === received;
}