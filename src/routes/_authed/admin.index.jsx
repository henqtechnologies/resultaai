import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { adminOverview } from "@/lib/server-fns";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { brl, percentual, TIPO_RESULTADO } from "@/lib/format";

export const Route = createFileRoute("/_authed/admin/")({
    head: () => ({ meta: [{ title: "Visão geral da plataforma | ResultaAI" }] }),
    component: AdminOverview,
});

function AdminOverview() {
    const { data, isLoading } = useQuery({ queryKey: ["admin", "overview"], queryFn: () => adminOverview() });

    if (isLoading || !data) {
        return <p className="px-4 py-8 text-sm text-slate-500 md:px-8">Carregando visão geral...</p>;
    }

    return (
        <div className="mx-auto w-full max-w-[1200px] space-y-4 px-4 py-5 md:px-8 md:py-8">
            <header>
                <p className="micro-label">Administração da plataforma</p>
                <h1 className="mt-1 font-display text-[1.5rem] font-bold text-[#0F172A]">Visão geral</h1>
                <p className="mt-1 text-[0.85rem] text-slate-500">
                    Resultados entregues, receita, custo de IA e margem por cliente neste mês.
                </p>
            </header>

            <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                <MetricCard label="Clientes ativos" value={data.clientes_ativos} hint={`de ${data.clientes_total} cadastrados`} />
                <MetricCard label="Resultados no mês" value={data.resultados_total} hint="todos os clientes" />
                <MetricCard label="Receita do mês" value={brl(data.receita)} hint={`${data.faturas_abertas} faturas em aberto`} />
                <MetricCard
                    label="Margem bruta"
                    value={brl(data.margem)}
                    hint={`${percentual(data.margem_pct)} · custo de IA ${brl(data.custo)}`}
                />
            </div>

            <section className="overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
                <div className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-3">
                    <h2 className="font-display text-[1.05rem] font-bold text-[#0F172A]">Margem por cliente</h2>
                    <Link to="/admin/clientes" className="text-[0.75rem] font-medium text-[#0D9488] hover:underline">
                        Gerenciar clientes
                    </Link>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[640px]">
                        <thead>
                            <tr className="border-b border-[#E2E8F0] text-left">
                                {["Cliente", "Resultados", "Receita", "Custo IA", "Margem", "Margem %"].map((head) => (
                                    <th key={head} className="px-4 py-2 text-[0.68rem] font-semibold uppercase tracking-[0.08em] text-slate-500">
                                        {head}
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {data.clientes.map((cliente) => (
                                <tr key={cliente.id} className="border-b border-[#EEF2F6] last:border-0">
                                    <td className="px-4 py-3">
                                        <p className="text-[0.85rem] font-medium text-[#0F172A]">{cliente.nome}</p>
                                        <p className="text-[0.72rem] text-slate-500">{cliente.nicho}</p>
                                    </td>
                                    <td className="px-4 py-3 text-[0.82rem] text-slate-600 tabular">{cliente.resultados}</td>
                                    <td className="px-4 py-3 text-[0.82rem] text-slate-600 tabular">{brl(cliente.receita)}</td>
                                    <td className="px-4 py-3 text-[0.82rem] text-slate-600 tabular">{brl(cliente.custo)}</td>
                                    <td className="px-4 py-3 text-[0.82rem] font-semibold text-[#0F172A] tabular">{brl(cliente.margem)}</td>
                                    <td className="px-4 py-3 text-[0.82rem] text-slate-600 tabular">{percentual(cliente.margem_pct)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>

            <section className="rounded-xl border border-[#E2E8F0] bg-white p-4">
                <h2 className="font-display text-[1.05rem] font-bold text-[#0F172A]">Resultados por serviço</h2>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {Object.entries(TIPO_RESULTADO).map(([key, label]) => (
                        <div key={key} className="rounded-lg border border-[#E2E8F0] px-3 py-2.5">
                            <p className="micro-label">{label}</p>
                            <p className="mt-1 font-display text-[1.35rem] font-bold text-[#0F172A] tabular">
                                {data.resultados_por_tipo?.[key] || 0}
                            </p>
                        </div>
                    ))}
                </div>
            </section>
        </div>
    );
}