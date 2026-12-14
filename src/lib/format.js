const TZ = "America/Sao_Paulo";

const brlFormatter = new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
});

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: TZ,
});

const dateTimeFormatter = new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TZ,
});

const timeFormatter = new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TZ,
});

const monthFormatter = new Intl.DateTimeFormat("pt-BR", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
});

const weekdayFormatter = new Intl.DateTimeFormat("pt-BR", {
    weekday: "short",
    timeZone: TZ,
});

function toDate(value) {
    if (!value) return null;
    const date = value instanceof Date ? value : new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
}

export function brl(value) {
    return brlFormatter.format(Number(value) || 0);
}

export function dataBR(value) {
    const date = toDate(value);
    return date ? dateFormatter.format(date) : "—";
}

export function dataHoraBR(value) {
    const date = toDate(value);
    return date ? dateTimeFormatter.format(date) : "—";
}

export function horaBR(value) {
    const date = toDate(value);
    return date ? timeFormatter.format(date) : "—";
}

export function diaSemanaBR(value) {
    const date = toDate(value);
    return date ? weekdayFormatter.format(date).replace(".", "") : "—";
}

/** "2026-11" → "novembro de 2026" */
export function periodoLabel(periodo) {
    if (!periodo) return "—";
    const date = toDate(`${periodo}-01T12:00:00Z`);
    return date ? monthFormatter.format(date) : periodo;
}

export function percentual(valor) {
    const number = Number(valor) || 0;
    const signal = number > 0 ? "+" : "";
    return `${signal}${number.toFixed(0)}%`;
}

export function diasAte(value) {
    const date = toDate(value);
    if (!date) return 0;
    return Math.max(0, Math.ceil((date.getTime() - Date.now()) / 86400000));
}

export const TIPO_RESULTADO = {
    agendamento_confirmado: "Agendamento confirmado",
    lead_qualificado: "Lead qualificado",
    relatorio_entregue: "Relatório entregue",
};

export const STATUS_RESULTADO = {
    pendente: "Em contestação",
    confirmado: "Confirmado",
    contestado: "Contestado",
    cobrado: "Cobrado",
};

export const STATUS_AGENDAMENTO = {
    pendente_aprovacao: "Aguardando aprovação",
    agendado: "Agendado",
    confirmado: "Confirmado",
    compareceu: "Compareceu",
    faltou: "Faltou",
    cancelado: "Cancelado",
};

export const STATUS_CONVERSA = {
    aberta: "Agente atendendo",
    com_humano: "Com humano",
    encerrada: "Encerrada",
};

export const AUTONOMIA = {
    autonomo: "Autônomo",
    com_aprovacao: "Com aprovação",
    apenas_sugestao: "Apenas sugestão",
};