import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { fetchList } from "@/lib/queries";

const MESES = [
    "janeiro",
    "fevereiro",
    "março",
    "abril",
    "maio",
    "junho",
    "julho",
    "agosto",
    "setembro",
    "outubro",
    "novembro",
    "dezembro",
];

const pad = (n) => String(n).padStart(2, "0");
const valor = (item) => Number(item.valor_unitario || 0);

function contar(results, tipo) {
    return results.filter((item) => item.tipo === tipo).length;
}

export function useDashboardData(orgId, org) {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const prevStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const prevEnd = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate(), 23, 59, 59);

    const current = useQuery({
        queryKey: ["dash", "current", orgId, monthStart.toISOString()],
        queryFn: () =>
            fetchList(
                "ResultEvent",
                { organization_id: orgId, data_ocorrencia: { $gte: monthStart.toISOString() } },
                { limit: 500, sort: "data_ocorrencia" }
            ),
        enabled: !!orgId,
    });

    const previous = useQuery({
        queryKey: ["dash", "previous", orgId, prevStart.toISOString()],
        queryFn: () =>
            fetchList(
                "ResultEvent",
                {
                    organization_id: orgId,
                    data_ocorrencia: { $gte: prevStart.toISOString(), $lte: prevEnd.toISOString() },
                },
                { limit: 500, sort: "data_ocorrencia" }
            ),
        enabled: !!orgId,
    });

    const service = useQuery({
        queryKey: ["service", "atendimento", orgId],
        queryFn: async () => {
            const rows = await fetchList(
                "ServiceInstance",
                { organization_id: orgId, tipo_servico: "atendimento_agendamento" },
                { limit: 1 }
            );
            return rows[0] || null;
        },
        enabled: !!orgId,
    });

    const data = useMemo(() => {
        const atuais = current.data || [];
        const anteriores = previous.data || [];
        const faturáveis = atuais.filter((item) => item.status !== "contestado");

        const agendamentos = contar(atuais, "agendamento_confirmado");
        const leads = contar(atuais, "lead_qualificado");
        const agPrev = contar(anteriores, "agendamento_confirmado");
        const leadsPrev = contar(anteriores, "lead_qualificado");

        const fatura = faturáveis.reduce((sum, item) => sum + valor(item), 0);
        const custoFuncionario = Number(org?.custo_funcionario_equivalente || 0);
        const economia = Math.max(0, custoFuncionario - fatura);

        const byDay = new Map();
        for (let d = 1; d <= now.getDate(); d++) {
            byDay.set(d, { dia: `${pad(d)}/${pad(now.getMonth() + 1)}`, agendamentos: 0, leads: 0 });
        }
        atuais.forEach((item) => {
            const date = new Date(item.data_ocorrencia);
            const entry = byDay.get(date.getDate());
            if (!entry) return;
            if (item.tipo === "agendamento_confirmado") entry.agendamentos += 1;
            if (item.tipo === "lead_qualificado") entry.leads += 1;
        });

        const variacao = (atual, anterior) => {
            if (!anterior) return atual > 0 ? 100 : 0;
            return ((atual - anterior) / anterior) * 100;
        };

        return {
            mesLabel: `${MESES[now.getMonth()]} de ${now.getFullYear()}`,
            agendamentos,
            leads,
            fatura,
            cobraveis: faturáveis.length,
            economia,
            valorEntregue: fatura,
            varAgendamentos: variacao(agendamentos, agPrev),
            varLeads: variacao(leads, leadsPrev),
            serie: Array.from(byDay.values()),
            recentes: atuais.slice().reverse().slice(0, 6),
        };
    }, [current.data, previous.data, org]);

    return {
        isLoading: current.isLoading || service.isLoading,
        data,
        service: service.data,
        refetch: async () => {
            await Promise.all([current.refetch(), previous.refetch(), service.refetch()]);
        },
    };
}