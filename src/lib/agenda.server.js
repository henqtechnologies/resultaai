import { pageItems } from "@/lib/page-items";
import { listarEventosGoogle } from "@/lib/google-calendar.server";

const TZ = "America/Sao_Paulo";
const DAY = 86400000;
const SP_DATE = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
});

function erro(message, status) {
    return Object.assign(new Error(message), { status });
}

export function configAgenda(org, service) {
    const cfg = service?.configuracoes || {};
    const duracao = Number(cfg.duracao_minutos);
    const intervalo = Number(cfg.intervalo_minutos);
    const dias = Array.isArray(cfg.dias_semana) && cfg.dias_semana.length ? cfg.dias_semana : [1, 2, 3, 4, 5];
    return {
        horaInicio: /^\d{2}:\d{2}$/.test(cfg.hora_inicio || "") ? cfg.hora_inicio : "09:00",
        horaFim: /^\d{2}:\d{2}$/.test(cfg.hora_fim || "") ? cfg.hora_fim : "18:00",
        duracao: duracao > 0 ? Math.min(duracao, 240) : 40,
        intervalo: intervalo >= 0 ? Math.min(intervalo, 120) : 10,
        dias,
        timezone: TZ,
    };
}

/** Intervalos ocupados: agenda interna da empresa + eventos do Google Calendar. */
export async function ocupacoes(client, organizationId, config, inicio, fim) {
    const internos = await pageItems(
        await client.entities.Appointment.filter(
            {
                organization_id: organizationId,
                status: { $nin: ["cancelado", "faltou"] },
                data_hora: { $gte: inicio.toISOString(), $lte: fim.toISOString() },
            },
            { limit: 200 }
        )
    );

    const google = await listarEventosGoogle(client, inicio.toISOString(), fim.toISOString());

    const blocos = internos.map((item) => {
        const comeco = new Date(item.data_hora).getTime();
        return { comeco, final: comeco + (config.duracao + config.intervalo) * 60000, origem: "interno" };
    });

    (google.eventos || []).forEach((evento) => {
        blocos.push({
            comeco: new Date(evento.inicio).getTime(),
            final: new Date(evento.fim).getTime(),
            origem: "google",
        });
    });

    return { blocos, google };
}

export async function listarHorariosLivres(client, user, p) {
    const organizationId = p.organization_id;
    if (!organizationId) throw erro("organization_id é obrigatório", 400);

    const servicos = await pageItems(
        await client.entities.ServiceInstance.filter(
            { organization_id: organizationId, tipo_servico: "atendimento_agendamento" },
            { limit: 1 }
        )
    );
    const org = await client.entities.Organization.get(organizationId);
    const config = configAgenda(org, servicos[0]);

    const dias = Math.min(Number(p.dias) || 5, 14);
    const base = p.data ? new Date(`${p.data}T12:00:00Z`) : new Date();
    const janelaInicio = new Date(base.getTime() - DAY);
    const janelaFim = new Date(base.getTime() + (dias + 2) * DAY);

    const { blocos, google } = await ocupacoes(client, organizationId, config, janelaInicio, janelaFim);

    const [hInicio, mInicio] = config.horaInicio.split(":").map(Number);
    const [hFim, mFim] = config.horaFim.split(":").map(Number);
    const abertura = hInicio * 60 + mInicio;
    const fechamento = hFim * 60 + mFim;
    const passo = config.duracao + config.intervalo;

    const horarios = [];
    for (let d = 0; d < dias; d++) {
        const dia = new Date(base.getTime() + d * DAY);
        const dayKey = SP_DATE.format(dia);
        const weekday = new Date(`${dayKey}T12:00:00-03:00`).getDay();
        if (!config.dias.includes(weekday)) continue;

        for (let cursor = abertura; cursor + config.duracao <= fechamento; cursor += passo) {
            const hora = `${String(Math.floor(cursor / 60)).padStart(2, "0")}:${String(cursor % 60).padStart(2, "0")}`;
            const inicioSlot = new Date(`${dayKey}T${hora}:00-03:00`);
            const fimSlot = new Date(inicioSlot.getTime() + config.duracao * 60000);
            if (inicioSlot.getTime() <= Date.now()) continue;
            const conflito = blocos.some(
                (bloco) => inicioSlot.getTime() < bloco.final && fimSlot.getTime() > bloco.comeco
            );
            if (!conflito) horarios.push(`${dayKey}T${hora}:00-03:00`);
        }
    }

    return {
        organization_id: organizationId,
        horarios: horarios.slice(0, 40),
        duracao_minutos: config.duracao,
        intervalo_minutos: config.intervalo,
        hora_inicio: config.horaInicio,
        hora_fim: config.horaFim,
        fonte: google.conectado ? "google_calendar" : "agenda_interna",
        erro_google: google.erro || null,
    };
}