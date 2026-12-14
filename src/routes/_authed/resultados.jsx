import { Link, createFileRoute } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { FileText } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/common/StatusBadge";
import { ContestDialog } from "@/components/resultados/ContestDialog";
import { useOrg } from "@/components/layout/OrgContext";
import { TIPO_RESULTADO, brl, dataBR, dataHoraBR, diasAte } from "@/lib/format";
import { useOrgList } from "@/lib/queries";
import { runOperation } from "@/lib/server-fns";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/resultados")({
    head: () => ({ meta: [{ title: "Resultados e contestação | ResultaAI" }] }),
    component: ResultadosPage,
});

const FILTROS = [
    { key: "todos", label: "Todos" },
    { key: "pendente", label: "Em contestação" },
    { key: "confirmado", label: "Confirmados" },
    { key: "cobrado", label: "Cobrados" },
    { key: "contestado", label: "Contestados" },
];

function ResultadosPage() {
    const { org } = useOrg();
    const queryClient = useQueryClient();
    const [filtro, setFiltro] = useState("todos");
    const [selecionado, setSelecionado] = useState(null);
    const [pending, setPending] = useState(false);

    const { data: resultados = [], isLoading } = useOrgList(
        "ResultEvent",
        org?.id,
        {},
        { sort: "-data_ocorrencia", limit: 200 }
    );

    const lista = filtro === "todos" ? resultados : resultados.filter((item) => item.status === filtro);
    const total = lista.reduce((sum, item) => sum + Number(item.valor_unitario || 0), 0);

    const contestar = async (motivo) => {
        setPending(true);
        try {
            await runOperation({
                data: {
                    acao: "contestar_resultado",
                    organization_id: org.id,
                    payload: { result_id: selecionado.id, motivo },
                    idempotency_key: `contest_${selecionado.id}`,
                },
            });
            await queryClient.invalidateQueries({ queryKey: ["ResultEvent"] });
            await queryClient.invalidateQueries({ queryKey: ["dash"] });
            toast.success("Contestação registrada. O resultado saiu da cobrança.");
            setSelecionado(null);
        } catch (error) {
            toast.error(error.message || "Não foi possível contestar");
        } finally {
            setPending(false);
        }
    };

    return (
        <div className="mx-auto w-full max-w-[1100px] px-4 py-5 md:px-8 md:py-8">
            <header className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h1 className="font-display text-[1.5rem] font-bold text-[#0F172A]">Resultados e contestação</h1>
                    <p className="mt-1 max-w-xl text-[0.85rem] text-slate-500">
                        Cada resultado tem evidência e 7 dias para ser contestado antes de entrar na fatura.
                    </p>
                </div>
                <div className="text-right">
                    <p className="micro-label">Total no filtro</p>
                    <p className="font-display text-[1.3rem] font-bold text-[#0F172A] tabular">{brl(total)}</p>
                </div>
            </header>

            <div className="mt-4 flex gap-1.5 overflow-x-auto pb-1">
                {FILTROS.map((item) => (
                    <button
                        key={item.key}
                        type="button"
                        onClick={() => setFiltro(item.key)}
                        className={cn(
                            "whitespace-nowrap rounded-full border px-3 py-1.5 text-[0.78rem] font-medium transition",
                            filtro === item.key
                                ? "border-[#0F172A] bg-[#0F172A] text-white"
                                : "border-[#E2E8F0] bg-white text-slate-600 hover:border-[#CBD5E1]"
                        )}
                    >
                        {item.label}
                    </button>
                ))}
            </div>

            <div className="mt-4 space-y-2">
                {isLoading && <p className="text-sm text-slate-500">Carregando resultados...</p>}
                {!isLoading && !lista.length && (
                    <p className="rounded-xl border border-dashed border-[#E2E8F0] bg-white px-5 py-10 text-center text-[0.85rem] text-slate-500">
                        Nenhum resultado neste filtro.
                    </p>
                )}
                {lista.map((item) => {
                    const contestavel =
                        ["pendente", "confirmado"].includes(item.status) &&
                        item.data_fim_contestacao &&
                        new Date(item.data_fim_contestacao) > new Date();
                    return (
                        <div key={item.id} className="rounded-xl border border-[#E2E8F0] bg-white p-4">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <p className="text-[0.88rem] font-semibold text-[#0F172A]">
                                            {TIPO_RESULTADO[item.tipo] || item.tipo}
                                        </p>
                                        <StatusBadge status={item.status} />
                                    </div>
                                    <p className="mt-1 text-[0.78rem] text-slate-500">
                                        {item.contato_nome || "—"} · {dataHoraBR(item.data_ocorrencia)}
                                    </p>
                                    {item.status === "contestado" && item.contestacao_motivo && (
                                        <p className="mt-1.5 rounded-md bg-[#FEF2F2] px-2 py-1 text-[0.75rem] text-[#B91C1C]">
                                            Motivo: {item.contestacao_motivo}
                                        </p>
                                    )}
                                    {contestavel && (
                                        <p className="mt-1 text-[0.72rem] text-slate-400">
                                            Contestação aberta até {dataBR(item.data_fim_contestacao)} ({diasAte(item.data_fim_contestacao)} dias)
                                        </p>
                                    )}
                                </div>
                                <div className="flex flex-col items-end gap-2">
                                    <span className="font-display text-[1rem] font-bold text-[#0F172A] tabular">
                                        {brl(item.valor_unitario)}
                                    </span>
                                    <div className="flex items-center gap-2">
                                        {item.conversation_id && (
                                            <Link
                                                to="/conversas/$conversationId"
                                                params={{ conversationId: item.conversation_id }}
                                                className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] px-2 py-1 text-[0.72rem] text-[#0F766E] hover:bg-[#F0FDFA]"
                                            >
                                                <FileText className="h-3 w-3" />
                                                Evidência
                                            </Link>
                                        )}
                                        {contestavel && (
                                            <button
                                                type="button"
                                                onClick={() => setSelecionado(item)}
                                                className="rounded-md border border-[#E2E8F0] px-2 py-1 text-[0.72rem] font-medium text-slate-600 hover:border-[#FECACA] hover:text-[#B91C1C]"
                                            >
                                                Contestar
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            <ContestDialog
                resultado={selecionado}
                onOpenChange={(open) => !open && setSelecionado(null)}
                onConfirm={contestar}
                pending={pending}
            />
        </div>
    );
}