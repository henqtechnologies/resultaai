import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { StatusBadge } from "@/components/common/StatusBadge";
import { TIPO_RESULTADO, brl, dataBR, periodoLabel } from "@/lib/format";

export const Route = createFileRoute("/_authed/faturas/$invoiceId")({
    head: () => ({ meta: [{ title: "Fatura | ResultaAI" }] }),
    component: FaturaDetalhe,
});

function FaturaDetalhe() {
    const { invoiceId } = Route.useParams();
    const { data: fatura, isLoading } = useQuery({
        queryKey: ["invoice", invoiceId],
        queryFn: () => base44.entities.Invoice.get(invoiceId),
    });

    if (isLoading || !fatura) {
        return <p className="px-4 py-8 text-sm text-slate-500 md:px-8">Carregando fatura...</p>;
    }

    const itens = fatura.itens || [];
    const totais = fatura.totais || {};

    return (
        <div className="mx-auto w-full max-w-[900px] px-4 py-5 md:px-8 md:py-8">
            <Link to="/faturas" className="inline-flex items-center gap-1.5 text-[0.8rem] font-medium text-slate-500 hover:text-[#0F172A]">
                <ArrowLeft className="h-4 w-4" />
                Faturas
            </Link>

            <header className="mt-3 rounded-xl border border-[#E2E8F0] bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <p className="micro-label">Fatura</p>
                        <h1 className="mt-1 font-display text-[1.5rem] font-bold capitalize text-[#0F172A]">
                            {periodoLabel(fatura.periodo)}
                        </h1>
                        <p className="mt-1 text-[0.8rem] text-slate-500">Emitida em {dataBR(fatura.gerada_em)}</p>
                    </div>
                    <div className="text-right">
                        <StatusBadge status={fatura.status === "paga" ? "cobrado" : "pendente"} label={fatura.status === "paga" ? "Paga" : "Aberta"} />
                        <p className="mt-2 font-display text-[1.6rem] font-bold text-[#0F172A] tabular">{brl(fatura.total)}</p>
                    </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#E2E8F0] pt-3 md:grid-cols-4">
                    {[
                        { label: "Agendamentos", value: totais.agendamentos ?? 0 },
                        { label: "Leads", value: totais.leads ?? 0 },
                        { label: "Relatórios", value: totais.relatorios ?? 0 },
                        { label: "Resultados", value: itens.length },
                    ].map((item) => (
                        <div key={item.label}>
                            <p className="micro-label">{item.label}</p>
                            <p className="mt-0.5 font-display text-[1.15rem] font-bold text-[#0F172A] tabular">{item.value}</p>
                        </div>
                    ))}
                </div>
            </header>

            {fatura.resumo_texto && (
                <section className="mt-4 rounded-xl border border-[#99F6E4] bg-[#F0FDFA] p-4">
                    <p className="text-[0.7rem] font-semibold uppercase tracking-[0.08em] text-[#0F766E]">Balanço do mês</p>
                    <p className="mt-1.5 text-[0.85rem] leading-relaxed text-[#134E4A]">{fatura.resumo_texto}</p>
                </section>
            )}

            <section className="mt-4 overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
                <div className="border-b border-[#E2E8F0] px-4 py-3">
                    <h2 className="font-display text-[1rem] font-bold text-[#0F172A]">Resultados cobrados</h2>
                </div>
                <div className="divide-y divide-[#EEF2F6]">
                    {itens.map((item, index) => (
                        <div key={`${item.result_id}-${index}`} className="flex items-center justify-between gap-3 px-4 py-2.5">
                            <div className="min-w-0">
                                <p className="truncate text-[0.83rem] font-medium text-[#0F172A]">
                                    {TIPO_RESULTADO[item.tipo] || item.tipo}
                                </p>
                                <p className="text-[0.74rem] text-slate-500">
                                    {item.contato_nome} · {dataBR(item.data_ocorrencia)}
                                </p>
                            </div>
                            <span className="shrink-0 text-[0.83rem] font-semibold text-[#0F172A] tabular">{brl(item.valor)}</span>
                        </div>
                    ))}
                </div>
                <div className="flex items-center justify-between border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-3">
                    <span className="text-[0.82rem] font-medium text-slate-600">Total</span>
                    <span className="font-display text-[1.05rem] font-bold text-[#0F172A] tabular">{brl(fatura.total)}</span>
                </div>
            </section>
        </div>
    );
}