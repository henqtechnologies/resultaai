import { Link, createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Bot, Hand, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { StatusBadge } from "@/components/common/StatusBadge";
import { ConversationThread } from "@/components/conversas/ConversationThread";
import { WhatsAppWindow } from "@/components/conversas/WhatsAppWindow";
import { useOrg } from "@/components/layout/OrgContext";
import { fetchList } from "@/lib/queries";
import { runOperation } from "@/lib/server-fns";

export const Route = createFileRoute("/_authed/conversas/$conversationId")({
    head: () => ({ meta: [{ title: "Conversa | ResultaAI" }] }),
    component: ConversaDetalhe,
});

function ConversaDetalhe() {
    const { conversationId } = Route.useParams();
    const { org } = useOrg();
    const queryClient = useQueryClient();
    const [pending, setPending] = useState(false);

    const conversa = useQuery({
        queryKey: ["conversation", conversationId],
        queryFn: () => base44.entities.Conversation.get(conversationId),
    });

    const mensagens = useQuery({
        queryKey: ["messages", conversationId],
        queryFn: () => fetchList("Message", { conversation_id: conversationId }, { limit: 200, sort: "data_hora" }),
    });

    const acao = async (nome, mensagem) => {
        setPending(true);
        try {
            await runOperation({
                data: { acao: nome, organization_id: org.id, payload: { conversation_id: conversationId } },
            });
            await queryClient.invalidateQueries({ queryKey: ["conversation", conversationId] });
            await queryClient.invalidateQueries({ queryKey: ["Conversation"] });
            toast.success(mensagem);
        } catch (error) {
            toast.error(error.message || "Não foi possível concluir a ação");
        } finally {
            setPending(false);
        }
    };

    const item = conversa.data;

    return (
        <div className="mx-auto w-full max-w-[900px] px-4 py-5 md:px-8 md:py-8">
            <Link to="/conversas" className="inline-flex items-center gap-1.5 text-[0.8rem] font-medium text-slate-500 hover:text-[#0F172A]">
                <ArrowLeft className="h-4 w-4" />
                Conversas
            </Link>

            {!item ? (
                <p className="mt-6 text-sm text-slate-500">Carregando conversa...</p>
            ) : (
                <>
                    <header className="mt-3 rounded-xl border border-[#E2E8F0] bg-white p-4">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                                <h1 className="font-display text-[1.25rem] font-bold text-[#0F172A]">{item.contact_nome}</h1>
                                <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[0.75rem] text-slate-500">
                                    <StatusBadge status={item.status} />
                                    <span className="capitalize">Canal: {item.canal}</span>
                                    {item.assumido_por_nome && <span>· Assumido por {item.assumido_por_nome}</span>}
                                </div>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {item.status !== "com_humano" ? (
                                    <button
                                        type="button"
                                        disabled={pending}
                                        onClick={() => acao("assumir_conversa", "Você assumiu a conversa")}
                                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] px-3 py-2 text-[0.8rem] font-semibold text-white disabled:opacity-60"
                                    >
                                        <Hand className="h-3.5 w-3.5" />
                                        Assumir conversa
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        disabled={pending}
                                        onClick={() => acao("devolver_ao_agente", "Conversa devolvida ao agente")}
                                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] px-3 py-2 text-[0.8rem] font-semibold text-[#0F172A] disabled:opacity-60"
                                    >
                                        <Bot className="h-3.5 w-3.5" />
                                        Devolver ao agente
                                    </button>
                                )}
                            </div>
                        </div>

                        {item.status === "com_humano" && item.resumo_handoff && (
                            <div className="mt-3 flex items-start gap-2 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2.5">
                                <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
                                <p className="text-[0.8rem] leading-relaxed text-[#78350F]">{item.resumo_handoff}</p>
                            </div>
                        )}

                        {item.sugestao_pendente && (
                            <div className="mt-3 rounded-lg border border-dashed border-[#FDE68A] bg-[#FFFBEB] px-3 py-2.5">
                                <p className="text-[0.7rem] font-semibold uppercase tracking-[0.08em] text-[#B45309]">
                                    Sugestão aguardando aprovação
                                </p>
                                <p className="mt-1 text-[0.82rem] text-[#78350F]">{item.sugestao_pendente}</p>
                            </div>
                        )}
                    </header>

                    <WhatsAppWindow orgId={org.id} conversation={item} mensagens={mensagens.data || []} />

                    <section className="mt-4 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 md:p-5">
                        <ConversationThread messages={mensagens.data || []} />
                    </section>
                </>
            )}
        </div>
    );
}