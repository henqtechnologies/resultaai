import { Link, createFileRoute } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { FileText, Receipt } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useOrg } from "@/components/layout/OrgContext";
import { brl, periodoLabel } from "@/lib/format";
import { useOrgList } from "@/lib/queries";
import { runOperation } from "@/lib/server-fns";

export const Route = createFileRoute("/_authed/faturas")({
    head: () => ({ meta: [{ title: "Faturas | ResultaAI" }] }),
    component: FaturasPage,
});

function FaturasPage() {
    const { org } = useOrg();
    const queryClient = useQueryClient();
    const [pending, setPending] = useState(false);

    const { data: faturas = [], isLoading } = useOrgList("Invoice", org?.id, {}, { sort: "-periodo", limit: 50 });

    const gerar = async () => {
        setPending(true);
        try {
            const resposta = await runOperation({
                data: {
                    acao: "gerar_fatura_mensal",
                    organization_id: org.id,
                    payload: {},
                    idempotency_key: `fatura_${org.id}_${new Date().toISOString().slice(0, 7)}`,
                },
            });
            await queryClient.invalidateQueries({ queryKey: ["Invoice"] });
            await queryClient.invalidateQueries({ queryKey: ["ResultEvent"] });
            toast.success(`Fatura de ${periodoLabel(resposta.periodo)} gerada: ${brl(resposta.total)}`);
        } catch (error) {
            toast.error(error.message || "Não foi possível gerar a fatura");
        } finally {
            setPending(false);
        }
    };

    return (
        <div className="mx-auto w-full max-w-[900px] px-4 py-5 md:px-8 md:py-8">
            <header className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h1 className="font-display text-[1.5rem] font-bold text-[#0F172A]">Faturas</h1>
                    <p className="mt-1 text-[0.85rem] text-slate-500">
                        Cada fatura lista os resultados cobrados depois da janela de contestação.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={gerar}
                    disabled={pending}
                    className="rounded-lg bg-[#0D9488] px-3.5 py-2 text-[0.82rem] font-semibold text-white hover:bg-[#0F766E] disabled:opacity-60"
                >
                    {pending ? "Gerando..." : "Gerar fatura do mês"}
                </button>
            </header>

            <div className="mt-4 space-y-2">
                {isLoading && <p className="text-sm text-slate-500">Carregando faturas...</p>}
                {!isLoading && !faturas.length && (
                    <div className="rounded-xl border border-dashed border-[#E2E8F0] bg-white px-5 py-10 text-center">
                        <Receipt className="mx-auto h-6 w-6 text-slate-400" />
                        <p className="mt-2 text-[0.85rem] text-slate-500">Nenhuma fatura gerada ainda.</p>
                    </div>
                )}
                {faturas.map((fatura) => (
                    <Link
                        key={fatura.id}
                        to="/faturas/$invoiceId"
                        params={{ invoiceId: fatura.id }}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3.5 hover:border-[#99F6E4]"
                    >
                        <div className="flex items-center gap-3">
                            <span className="rounded-lg bg-[#F0FDFA] p-2 text-[#0F766E]">
                                <FileText className="h-4 w-4" />
                            </span>
                            <div>
                                <p className="text-[0.88rem] font-semibold capitalize text-[#0F172A]">{periodoLabel(fatura.periodo)}</p>
                                <p className="text-[0.75rem] text-slate-500">
                                    {(fatura.itens || []).length} resultados cobrados
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            <StatusBadge status={fatura.status} label={fatura.status === "paga" ? "Paga" : fatura.status === "atrasada" ? "Atrasada" : "Aberta"} />
                            <span className="font-display text-[1rem] font-bold text-[#0F172A] tabular">{brl(fatura.total)}</span>
                        </div>
                    </Link>
                ))}
            </div>
        </div>
    );
}