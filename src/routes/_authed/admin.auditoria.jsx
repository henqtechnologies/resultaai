import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { fetchList } from "@/lib/queries";
import { dataHoraBR } from "@/lib/format";

export const Route = createFileRoute("/_authed/admin/auditoria")({
    head: () => ({ meta: [{ title: "Log de auditoria | ResultaAI" }] }),
    component: AdminAuditoria,
});

function AdminAuditoria() {
    const [cliente, setCliente] = useState("todos");
    const [agente, setAgente] = useState("todos");

    const { data, isLoading } = useQuery({
        queryKey: ["admin", "auditoria"],
        queryFn: async () => {
            const [orgs, logs] = await Promise.all([
                fetchList("Organization", {}, { limit: 100 }),
                fetchList("ActionLog", {}, { limit: 300, sort: "-data" }),
            ]);
            return { orgs, logs };
        },
    });

    const orgs = data?.orgs || [];
    const logs = data?.logs || [];
    const nomes = useMemo(() => new Map(orgs.map((org) => [org.id, org.nome])), [orgs]);
    const agentes = useMemo(() => Array.from(new Set(logs.map((item) => item.agente))).filter(Boolean), [logs]);

    const filtrados = logs.filter(
        (item) =>
            (cliente === "todos" || item.organization_id === cliente) && (agente === "todos" || item.agente === agente)
    );

    return (
        <div className="mx-auto w-full max-w-[1100px] px-4 py-5 md:px-8 md:py-8">
            <header>
                <p className="micro-label">Administração da plataforma</p>
                <h1 className="mt-1 font-display text-[1.5rem] font-bold text-[#0F172A]">Log de auditoria</h1>
                <p className="mt-1 text-[0.85rem] text-slate-500">
                    Trilha imutável de tudo que os agentes e operadores executaram.
                </p>
            </header>

            <div className="mt-4 flex flex-wrap gap-2">
                <select
                    value={cliente}
                    onChange={(event) => setCliente(event.target.value)}
                    className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-[0.8rem]"
                >
                    <option value="todos">Todos os clientes</option>
                    {orgs.map((org) => (
                        <option key={org.id} value={org.id}>
                            {org.nome}
                        </option>
                    ))}
                </select>
                <select
                    value={agente}
                    onChange={(event) => setAgente(event.target.value)}
                    className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-[0.8rem]"
                >
                    <option value="todos">Todos os agentes</option>
                    {agentes.map((item) => (
                        <option key={item} value={item}>
                            {item}
                        </option>
                    ))}
                </select>
                <span className="ml-auto self-center text-[0.76rem] text-slate-500">{filtrados.length} registros</span>
            </div>

            <div className="mt-4 overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
                {isLoading && <p className="px-4 py-6 text-sm text-slate-500">Carregando registros...</p>}
                <div className="divide-y divide-[#EEF2F6]">
                    {filtrados.slice(0, 150).map((item) => (
                        <div key={item.id} className="px-4 py-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <p className="text-[0.82rem] font-medium text-[#0F172A]">
                                    <span className="font-mono text-[0.75rem] text-[#0F766E]">{item.acao}</span>
                                    <span className="text-slate-400"> · </span>
                                    {nomes.get(item.organization_id) || "—"}
                                </p>
                                <span className="text-[0.72rem] text-slate-400 tabular">{dataHoraBR(item.data)}</span>
                            </div>
                            <p className="mt-0.5 text-[0.74rem] text-slate-500">
                                {item.agente} · entrada {item.entrada} · saída {item.saida}
                            </p>
                        </div>
                    ))}
                    {!isLoading && !filtrados.length && (
                        <p className="px-4 py-6 text-[0.85rem] text-slate-500">Nenhum registro com estes filtros.</p>
                    )}
                </div>
            </div>
        </div>
    );
}