import { CALENDAR_CONNECTOR_ID, CALENDAR_TIMEZONE } from "@/lib/calendar-config";

const BASE = "https://www.googleapis.com/calendar/v3";

/** Conexão da agenda do usuário logado (app-user connector). */
export async function getConexaoAgenda(client) {
    if (!CALENDAR_CONNECTOR_ID) return null;
    try {
        const connection = await client.connectors.getCurrentAppUserConnection(CALENDAR_CONNECTOR_ID);
        return connection?.accessToken ? connection : null;
    } catch {
        return null;
    }
}

function normalizarEvento(evento) {
    const inicio = evento.start?.dateTime || (evento.start?.date ? `${evento.start.date}T00:00:00-03:00` : null);
    const fim = evento.end?.dateTime || (evento.end?.date ? `${evento.end.date}T23:59:59-03:00` : null);
    return {
        id: evento.id,
        titulo: evento.summary || "Ocupado",
        inicio,
        fim,
    };
}

export async function listarEventosGoogle(client, timeMin, timeMax) {
    const conexao = await getConexaoAgenda(client);
    if (!conexao) return { conectado: false, eventos: [] };

    const url =
        `${BASE}/calendars/primary/events?singleEvents=true&orderBy=startTime&maxResults=250` +
        `&timeMin=${encodeURIComponent(timeMin)}&timeMax=${encodeURIComponent(timeMax)}`;

    try {
        const response = await fetch(url, { headers: { Authorization: `Bearer ${conexao.accessToken}` } });
        if (!response.ok) {
            return { conectado: true, eventos: [], erro: `Google Calendar ${response.status}` };
        }
        const json = await response.json();
        const eventos = (json.items || [])
            .filter((evento) => evento.status !== "cancelled")
            .map(normalizarEvento)
            .filter((evento) => evento.inicio && evento.fim);
        return { conectado: true, eventos };
    } catch (error) {
        return { conectado: true, eventos: [], erro: error?.message || "Falha ao consultar o Google Calendar" };
    }
}

export async function criarEventoGoogle(client, { titulo, descricao, inicio, fim }) {
    const conexao = await getConexaoAgenda(client);
    if (!conexao) return { ok: false, motivo: "sem_conexao" };

    try {
        const response = await fetch(`${BASE}/calendars/primary/events?sendUpdates=none`, {
            method: "POST",
            headers: { Authorization: `Bearer ${conexao.accessToken}`, "Content-Type": "application/json" },
            body: JSON.stringify({
                summary: titulo,
                description: descricao,
                start: { dateTime: new Date(inicio).toISOString(), timeZone: CALENDAR_TIMEZONE },
                end: { dateTime: new Date(fim).toISOString(), timeZone: CALENDAR_TIMEZONE },
            }),
        });
        const json = await response.json().catch(() => ({}));
        if (!response.ok) {
            return { ok: false, motivo: "erro_google", erro: json?.error?.message || `Erro ${response.status}` };
        }
        return { ok: true, id: json.id, link: json.htmlLink || "" };
    } catch (error) {
        return { ok: false, motivo: "erro_rede", erro: error?.message || "Falha ao criar evento" };
    }
}