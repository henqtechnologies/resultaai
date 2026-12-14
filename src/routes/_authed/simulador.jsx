import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Send, UserPlus } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { ConversationThread } from "@/components/conversas/ConversationThread";
import { useOrg } from "@/components/layout/OrgContext";
import { AUTONOMIA, dataHoraBR } from "@/lib/format";
import { fetchList, useOrgList } from "@/lib/queries";
import { runOperation } from "@/lib/server-fns";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/simulador")({
    head: () => ({ meta: [{ title: "Simulador de WhatsApp | ResultaAI" }] }),
    component: SimuladorPage,
});

function SimuladorPage() {
    const { org } = useOrg();
    const queryClient = useQueryClient();
    const [contactId, setContactId] = useState("");
    const [conversationId, setConversationId] = useState("");
    const [texto, setTexto] = useState("");
    const [enviando, setEnviando] = useState(false);
    const [ultimaAcao, setUltimaAcao] = useState(null);
    const [novoNome, setNovoNome] = useState("");
    const [criando, setCriando] = useState(false);

    const { data: contatos = [], isLoading } = useOrgList("Contact", org?.id, {}, { sort: "-created_date", limit: 60 });
    const { service } = useQuery({
        queryKey: ["service", "sim", org?.id],
        queryFn: async () => {
            const rows = await fetchList(
                "ServiceInstance",
                { organization_id: org?.id, tipo_servico: "atendimento_agendamento" },
                { limit: 1 }
            );
            return rows[0] || null;
        },
        enabled: !!org?.id,
    });

    useEffect(() => {
        if (!contactId && contatos.length) setContactId(contatos[0].id);
    }, [contatos, contactId]);

    const mensagens = useQuery({
        queryKey: ["sim", "messages", conversationId],
        queryFn: () => fetchList("Message", { conversation_id: conversationId }, { limit: 100, sort: "data_hora" }),
        enabled: !!conversationId,
    });

    const selecionarContato = async (id) => {
        setContactId(id);
        setUltimaAcao(null);
        const encontradas = await base44.entities.Conversation.filter(
            { organization_id: org.id, contact_id: id },
            { limit: 1, sort: "-ultima_interacao" }
        );
        const lista = Array.isArray(encontradas) ? encontradas : encontradas.items || [];
        setConversationId(lista[0]?.id || "");
    };

    const criarContato = async () => {
        if (!novoNome.trim()) return;
        setCriando(true);
        try {
            const novo = await runOperation({
                data: {
                    acao: "criar_contato",
                    organization_id: org.id,
                    payload: { nome: novoNome.trim(), origem: "whatsapp" },
                },
            });
            await queryClient.invalidateQueries({ queryKey: ["Contact"] });
            setNovoNome("");
            setConversationId("");
            setContactId(novo.contact_id);
            toast.success(`Contato ${novo.nome} criado`);
        } catch (error) {
            toast.error(error.message || "Não foi possível criar o contato");
        } finally {
            setCriando(false);
        }
    };

    const enviar = async () => {
        if (!texto.trim() || !contactId) return;
        setEnviando(true);
        try {
            const recebida = await runOperation({
                data: {
                    acao: "receber_mensagem",
                    organization_id: org.id,
                    payload: {
                        contact_id: contactId,
                        conversation_id: conversationId || undefined,
                        conteudo: texto.trim(),
                        canal: "whatsapp",
                    },
                },
            });
            const conversa = recebida.conversation_id;
            setConversationId(conversa);
            setTexto("");

            const resposta = await runOperation({
                data: {
                    acao: "responder_conversa",
                    organization_id: org.id,
                    payload: { conversation_id: conversa },
                },
            });

            if (resposta.respondido === false) {
                setUltimaAcao({ tipo: "pausado", texto: "Agente pausado: nenhuma resposta foi gerada." });
            } else if (resposta.agendamento) {
                setUltimaAcao({
                    tipo: "agendamento",
                    texto: `Agendamento criado para ${dataHoraBR(resposta.agendamento.data_hora)}${resposta.agendamento.status === "pendente_aprovacao" ? " (aguardando aprovação do gestor)" : ""
                        }${resposta.resultado ? ` · resultado registrado (${resposta.autonomia})` : ""}`,
                });
            } else if (resposta.acao === "handoff") {
                setUltimaAcao({ tipo: "handoff", texto: "O agente encaminhou a conversa para um atendente humano." });
            } else if (resposta.sugestao) {
                setUltimaAcao({ tipo: "sugestao", texto: "Modo apenas sugestão: a resposta ficou aguardando aprovação." });
            } else {
                setUltimaAcao({ tipo: "ok", texto: "Resposta enviada pelo agente." });
            }

            await queryClient.invalidateQueries({ queryKey: ["sim", "messages", conversa] });
            await queryClient.invalidateQueries({ queryKey: ["Conversation"] });
            await queryClient.invalidateQueries({ queryKey: ["dash"] });
        } catch (error) {
            toast.error(error.message || "Não foi possível enviar a mensagem");
        } finally {
            setEnviando(false);
        }
    };

    const contato = contatos.find((item) => item.id === contactId);

    return (
        <div className="mx-auto w-full max-w-[1200px] px-4 py-5 md:px-8 md:py-8">
            <header>
                <h1 className="font-display text-[1.5rem] font-bold text-[#0F172A]">Simulador de WhatsApp</h1>
                <p className="mt-1 text-[0.85rem] text-slate-500">
                    Escreva como se fosse um contato. O agente responde com a base de conhecimento, qualifica e agenda.
                </p>
            </header>

            <div className="mt-4 grid gap-4 lg:grid-cols-[280px_1fr]">
                <aside className="rounded-xl border border-[#E2E8F0] bg-white p-3">
                    <p className="micro-label px-1">Contatos de teste</p>
                    <div className="mt-2 max-h-[280px] space-y-1 overflow-y-auto lg:max-h-[420px]">
                        {isLoading && <p className="px-1 py-2 text-[0.8rem] text-slate-500">Carregando...</p>}
                        {contatos.map((item) => (
                            <button
                                key={item.id}
                                type="button"
                                onClick={() => selecionarContato(item.id)}
                                className={cn(
                                    "w-full rounded-lg px-2.5 py-2 text-left text-[0.82rem] transition",
                                    contactId === item.id ? "bg-[#F0FDFA] font-semibold text-[#0F766E]" : "text-slate-600 hover:bg-[#F8FAFC]"
                                )}
                            >
                                {item.nome}
                                <span className="block text-[0.7rem] font-normal text-slate-400">{item.telefone}</span>
                            </button>
                        ))}
                    </div>
                    <div className="mt-3 border-t border-[#E2E8F0] pt-3">
                        <div className="flex gap-1.5">
                            <input
                                value={novoNome}
                                onChange={(event) => setNovoNome(event.target.value)}
                                placeholder="Novo contato"
                                className="min-w-0 flex-1 rounded-lg border border-[#E2E8F0] px-2 py-1.5 text-[0.8rem] outline-none focus:border-[#0D9488]"
                            />
                            <button
                                type="button"
                                onClick={criarContato}
                                disabled={criando || !novoNome.trim()}
                                className="rounded-lg bg-[#0F172A] px-2 py-1.5 text-white disabled:opacity-50"
                            >
                                <UserPlus className="h-3.5 w-3.5" />
                            </button>
                        </div>
                    </div>
                </aside>

                <section className="flex min-h-[520px] flex-col rounded-xl border border-[#E2E8F0] bg-white">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] px-4 py-3">
                        <div>
                            <p className="text-[0.9rem] font-semibold text-[#0F172A]">{contato?.nome || "Selecione um contato"}</p>
                            <p className="text-[0.72rem] text-slate-500">
                                Canal simulado: WhatsApp · Autonomia: {AUTONOMIA[service?.nivel_autonomia] || "não configurada"}
                                {service && service.ativo === false ? " · agente pausado" : ""}
                            </p>
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto bg-[#F8FAFC] p-4">
                        {conversationId ? (
                            <ConversationThread messages={mensagens.data || []} />
                        ) : (
                            <div className="flex h-full items-center justify-center">
                                <p className="max-w-xs text-center text-[0.85rem] text-slate-500">
                                    Envie a primeira mensagem como se fosse {contato?.nome || "o contato"} para iniciar o atendimento.
                                </p>
                            </div>
                        )}
                    </div>

                    {ultimaAcao && (
                        <div
                            className={cn(
                                "mx-4 mt-3 rounded-lg border px-3 py-2 text-[0.78rem]",
                                ultimaAcao.tipo === "agendamento"
                                    ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]"
                                    : ultimaAcao.tipo === "handoff"
                                        ? "border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]"
                                        : "border-[#E2E8F0] bg-[#F8FAFC] text-slate-600"
                            )}
                        >
                            {ultimaAcao.texto}
                        </div>
                    )}

                    <div className="border-t border-[#E2E8F0] p-3">
                        <div className="flex items-end gap-2">
                            <textarea
                                value={texto}
                                onChange={(event) => setTexto(event.target.value)}
                                onKeyDown={(event) => {
                                    if (event.key === "Enter" && !event.shiftKey) {
                                        event.preventDefault();
                                        enviar();
                                    }
                                }}
                                rows={2}
                                placeholder="Digite a mensagem do contato..."
                                className="min-h-[52px] flex-1 resize-none rounded-lg border border-[#E2E8F0] px-3 py-2 text-[0.85rem] outline-none focus:border-[#0D9488]"
                            />
                            <button
                                type="button"
                                onClick={enviar}
                                disabled={enviando || !texto.trim() || !contactId}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D9488] px-3 py-2.5 text-[0.82rem] font-semibold text-white hover:bg-[#0F766E] disabled:opacity-60"
                            >
                                <Send className="h-4 w-4" />
                                {enviando ? "Enviando..." : "Enviar"}
                            </button>
                        </div>
                    </div>
                </section>
            </div>
        </div>
    );
}