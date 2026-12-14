import { Link } from "@tanstack/react-router";
import { FileText } from "lucide-react";
import { StatusBadge } from "@/components/common/StatusBadge";
import { TIPO_RESULTADO, brl, dataHoraBR } from "@/lib/format";

function Evidencia({ item }) {
    if (!item.conversation_id) {
        return <span className="text-[0.72rem] text-slate-400">sem link</span>;
    }
    return (
        <Link
            to="/conversas/$conversationId"
            params={{ conversationId: item.conversation_id }}
            className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] px-2 py-1 font-mono text-[0.7rem] text-[#0F766E] hover:border-[#99F6E4] hover:bg-[#F0FDFA]"
        >
            <FileText className="h-3 w-3" />
            conversa
        </Link>
    );
}

export function RecentResults({ items }) {
    return (
        <section className="rounded-xl border border-[#E2E8F0] bg-white">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] px-4 py-3.5 md:px-5">
                <h2 className="font-display text-[1.05rem] font-bold text-[#0F172A]">Últimos resultados entregues</h2>
                <Link to="/resultados" className="text-[0.74rem] font-medium text-[#0D9488] hover:underline">
                    Ver todos e contestar
                </Link>
            </div>

            {!items.length ? (
                <p className="px-5 py-8 text-center text-[0.85rem] text-slate-500">
                    Nenhum resultado registrado neste mês ainda.
                </p>
            ) : (
                <>
                    <div className="hidden md:block">
                        <table className="w-full">
                            <thead>
                                <tr className="border-b border-[#E2E8F0] text-left">
                                    {["Data e hora", "Tipo", "Contato", "Valor", "Evidência", "Contestação"].map((head) => (
                                        <th
                                            key={head}
                                            className="px-4 py-2 text-[0.68rem] font-semibold uppercase tracking-[0.08em] text-slate-500 last:pr-5"
                                        >
                                            {head}
                                        </th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {items.map((item) => (
                                    <tr key={item.id} className="border-b border-[#EEF2F6] last:border-0 hover:bg-[#F8FAFC]">
                                        <td className="whitespace-nowrap px-4 py-3 text-[0.8rem] text-slate-600 tabular">
                                            {dataHoraBR(item.data_ocorrencia)}
                                        </td>
                                        <td className="px-4 py-3 text-[0.82rem] font-medium text-[#0F172A]">
                                            {TIPO_RESULTADO[item.tipo] || item.tipo}
                                        </td>
                                        <td className="px-4 py-3 text-[0.82rem] text-slate-600">{item.contato_nome || "—"}</td>
                                        <td className="whitespace-nowrap px-4 py-3 text-[0.82rem] font-semibold text-[#0F172A] tabular">
                                            {brl(item.valor_unitario)}
                                        </td>
                                        <td className="px-4 py-3">
                                            <Evidencia item={item} />
                                        </td>
                                        <td className="px-4 py-3 pr-5">
                                            <StatusBadge status={item.status} />
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    <ul className="divide-y divide-[#EEF2F6] md:hidden">
                        {items.slice(0, 5).map((item) => (
                            <li key={item.id} className="px-4 py-3">
                                <div className="flex items-start justify-between gap-3">
                                    <div className="min-w-0">
                                        <p className="text-[0.85rem] font-semibold text-[#0F172A]">
                                            {TIPO_RESULTADO[item.tipo] || item.tipo}
                                        </p>
                                        <p className="truncate text-[0.78rem] text-slate-500">
                                            {item.contato_nome} · {dataHoraBR(item.data_ocorrencia)}
                                        </p>
                                    </div>
                                    <span className="shrink-0 text-[0.85rem] font-semibold text-[#0F172A] tabular">
                                        {brl(item.valor_unitario)}
                                    </span>
                                </div>
                                <div className="mt-2 flex items-center justify-between gap-2">
                                    <StatusBadge status={item.status} />
                                    <Evidencia item={item} />
                                </div>
                            </li>
                        ))}
                    </ul>
                </>
            )}
        </section>
    );
}