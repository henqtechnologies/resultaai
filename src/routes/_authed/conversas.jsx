import { Link, createFileRoute } from "@tanstack/react-router";
import { MessagesSquare } from "lucide-react";
import { useState } from "react";
import { StatusBadge } from "@/components/common/StatusBadge";
import { useOrg } from "@/components/layout/OrgContext";
import { dataHoraBR } from "@/lib/format";
import { useOrgList } from "@/lib/queries";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/conversas")({
    head: () => ({ meta: [{ title: "Conversas | ResultaAI" }] }),
    component: ConversasPage,
});

const FILTROS = [
    { key: "todas", label: "Todas" },
    { key: "aberta", label: "Agente atendendo" },
    { key: "com_humano", label: "Com humano" },
    { key: "encerrada", label: "Encerradas" },
];

function ConversasPage() {
    const { org } = useOrg();
    const [filtro, setFiltro] = useState("todas");
    const { data: conversas = [], isLoading } = useOrgList(
        "Conversation",
        org?.id,
        {},
        { sort: "-ultima_interacao", limit: 100 }
    );

    const lista = filtro === "todas" ? conversas : conversas.filter((item) => item.status === filtro);

    return (
        <div className="mx-auto w-full max-w-[1100px] px-4 py-5 md:px-8 md:py-8">
            <header className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h1 className="font-display text-[1.5rem] font-bold text-[#0F172A]">Conversas</h1>
                    <p className="mt-1 text-[0.85rem] text-slate-500">
                        Atendimentos conduzidos pelo agente. Assuma quando precisar falar diretamente.
                    </p>
                </div>
                <span className="text-[0.78rem] text-slate-500">{lista.length} conversas</span>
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
                {isLoading && <p className="text-sm text-slate-500">Carregando conversas...</p>}
                {!isLoading && !lista.length && (
                    <div className="rounded-xl border border-dashed border-[#E2E8F0] bg-white px-5 py-10 text-center">
                        <MessagesSquare className="mx-auto h-6 w-6 text-slate-400" />
                        <p className="mt-2 text-[0.85rem] text-slate-500">Nenhuma conversa neste filtro.</p>
                    </div>
                )}
                {lista.map((item) => (
                    <Link
                        key={item.id}
                        to="/conversas/$conversationId"
                        params={{ conversationId: item.id }}
                        className="flex items-start justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3.5 transition hover:border-[#99F6E4]"
                    >
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                                <p className="text-[0.88rem] font-semibold text-[#0F172A]">{item.contact_nome}</p>
                                <StatusBadge status={item.status} />
                                {Number(item.nao_lidas) > 0 && (
                                    <span className="rounded-full bg-[#0D9488] px-1.5 py-0.5 text-[0.65rem] font-bold text-white">
                                        {item.nao_lidas} nova{item.nao_lidas > 1 ? "s" : ""}
                                    </span>
                                )}
                            </div>
                            <p className="mt-1 line-clamp-1 text-[0.8rem] text-slate-500">{item.ultima_mensagem}</p>
                        </div>
                        <span className="shrink-0 text-[0.72rem] text-slate-400 tabular">
                            {dataHoraBR(item.ultima_interacao)}
                        </span>
                    </Link>
                ))}
            </div>
        </div>
    );
}