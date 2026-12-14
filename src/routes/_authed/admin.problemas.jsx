import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, MessagesSquare, ShieldAlert } from "lucide-react";
import { StatusBadge } from "@/components/common/StatusBadge";
import { TIPO_RESULTADO, brl, dataHoraBR } from "@/lib/format";
import { fetchList } from "@/lib/queries";

export const Route = createFileRoute("/_authed/admin/problemas")({
    head: () => ({ meta: [{ title: "Fila de problemas | ResultaAI" }] }),
    component: AdminProblemas,
});

function AdminProblemas() {
    const { data, isLoading } = useQuery({
        queryKey: ["admin", "problemas"],
        queryFn: async () => {
            const [orgs, contestados, escaladas, erros] = await Promise.all([
                fetchList("Organization", {}, { limit: 100 }),
                fetchList("ResultEvent", { status: "contestado" }, { limit: 50, sort: "-data_ocorrencia" }),
                fetchList("Conversation", { status: "com_humano" }, { limit: 50, sort: "-ultima_interacao" }),
                fetchList("ActionLog", { acao: "erro_integracao" }, { limit: 30, sort: "-data" }),
            ]);
            const nomes = new Map(orgs.map((org) => [org.id, org.nome]));
            return {
                contestados: contestados.map((item) => ({ ...item, orgNome: nomes.get(item.organization_id) || "—" })),
                escaladas: escaladas.map((item) => ({ ...item, orgNome: nomes.get(item.organization_id) || "—" })),
                erros: erros.map((item) => ({ ...item, orgNome: nomes.get(item.organization_id) || "—" })),
            };
        },
    });

    const blocos = [
        { key: "contestados", titulo: "Resultados contestados", icon: ShieldAlert, itens: data?.contestados || [] },
        { key: "escaladas", titulo: "Conversas escaladas", icon: MessagesSquare, itens: data?.escaladas || [] },
        { key: "erros", titulo: "Erros de integração", icon: AlertTriangle, itens: data?.erros || [] },
    ];

    return (
        <div className="mx-auto w-full max-w-[1100px] space-y-4 px-4 py-5 md:px-8 md:py-8">
            <header>
                <p className="micro-label">Administração da plataforma</p>
                <h1 className="mt-1 font-display text-[1.5rem] font-bold text-[#0F172A]">Fila de problemas</h1>
                <p className="mt-1 text-[0.85rem] text-slate-500">
                    Tudo que exige decisão humana: contestações, escalonamentos e falhas de canal.
                </p>
            </header>

            {isLoading && <p className="text-sm text-slate-500">Carregando...</p>}

            {blocos.map((bloco) => {
                const Icon = bloco.icon;
                return (
                    <section key={bloco.key} className="rounded-xl border border-[#E2E8F0] bg-white">
                        <div className="flex items-center gap-2 border-b border-[#E2E8F0] px-4 py-3">
                            <Icon className="h-4 w-4 text-[#0F766E]" />
                            <h2 className="font-display text-[1rem] font-bold text-[#0F172A]">{bloco.titulo}</h2>
                            <span className="ml-auto rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[0.7rem] font-semibold text-slate-600">
                                {bloco.itens.length}
                            </span>
                        </div>
                        <div className="divide-y divide-[#EEF2F6]">
                            {!bloco.itens.length && (
                                <p className="px-4 py-4 text-[0.82rem] text-slate-500">Nada aqui. Tudo em ordem.</p>
                            )}
                            {bloco.itens.map((item) => (
                                <div key={item.id} className="flex flex-wrap items-start justify-between gap-2 px-4 py-3">
                                    <div className="min-w-0">
                                        <p className="text-[0.84rem] font-medium text-[#0F172A]">{item.orgNome}</p>
                                        <p className="text-[0.76rem] text-slate-500">
                                            {bloco.key === "contestados" &&
                                                `${TIPO_RESULTADO[item.tipo] || item.tipo} · ${item.contato_nome} · ${brl(item.valor_unitario)}`}
                                            {bloco.key === "contestados" && item.contestacao_motivo && ` — "${item.contestacao_motivo}"`}
                                            {bloco.key === "escaladas" && `${item.contact_nome} · ${item.resumo_handoff || "sem resumo"}`}
                                            {bloco.key === "erros" && `${item.agente} · ${item.saida}`}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        {bloco.key === "contestados" && <StatusBadge status="contestado" />}
                                        {bloco.key === "escaladas" && <StatusBadge status="com_humano" />}
                                        <span className="text-[0.72rem] text-slate-400 tabular">
                                            {dataHoraBR(item.contestado_em || item.ultima_interacao || item.data)}
                                        </span>
                                        {bloco.key === "escaladas" && (
                                            <Link
                                                to="/conversas/$conversationId"
                                                params={{ conversationId: item.id }}
                                                className="text-[0.74rem] font-medium text-[#0D9488] hover:underline"
                                            >
                                                Abrir
                                            </Link>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>
                );
            })}
        </div>
    );
}