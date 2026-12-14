import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Clock, Send } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { dataHoraBR } from "@/lib/format";
import { getWhatsAppChannel, sendWhatsAppTemplate } from "@/lib/whatsapp-fns";

const VINTE_QUATRO_HORAS = 24 * 60 * 60 * 1000;

export function WhatsAppWindow({ orgId, conversation, mensagens }) {
    const queryClient = useQueryClient();
    const [template, setTemplate] = useState("");
    const [pending, setPending] = useState(false);

    const { data } = useQuery({
        queryKey: ["whatsapp", orgId],
        queryFn: () => getWhatsAppChannel({ data: { organization_id: orgId } }),
        enabled: !!orgId,
    });

    const canal = data?.canal;
    if (!canal || conversation?.canal !== "whatsapp") return null;

    const entradas = (mensagens || [])
        .filter((item) => item.remetente === "contato" && item.data_hora)
        .map((item) => new Date(item.data_hora).getTime())
        .sort((a, b) => b - a);
    const ultimaEntrada = entradas[0] || 0;
    const expiraEm = ultimaEntrada + VINTE_QUATRO_HORAS;
    const aberta = ultimaEntrada > 0 && Date.now() < expiraEm;
    const templates = canal.templates || [];

    const enviar = async () => {
        const escolhido = templates.find((item) => item.nome === template);
        if (!escolhido) return;
        setPending(true);
        try {
            await sendWhatsAppTemplate({
                data: {
                    organization_id: orgId,
                    conversation_id: conversation.id,
                    template_name: escolhido.nome,
                    language: escolhido.idioma || "pt_BR",
                },
            });
            await queryClient.invalidateQueries({ queryKey: ["messages", conversation.id] });
            await queryClient.invalidateQueries({ queryKey: ["Conversation"] });
            setTemplate("");
            toast.success("Template enviado pelo WhatsApp");
        } catch (error) {
            toast.error(error.message || "Não foi possível enviar o template");
        } finally {
            setPending(false);
        }
    };

    if (aberta) {
        return (
            <div className="mt-3 flex items-center gap-2 rounded-lg border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-2">
                <Clock className="h-4 w-4 shrink-0 text-[#047857]" />
                <p className="text-[0.78rem] text-[#065F46]">
                    Janela de 24h aberta até {dataHoraBR(new Date(expiraEm).toISOString())}. O agente pode responder livremente.
                </p>
            </div>
        );
    }

    return (
        <div className="mt-3 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2.5">
            <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 shrink-0 text-[#B45309]" />
                <p className="text-[0.78rem] text-[#78350F]">
                    {ultimaEntrada
                        ? `Janela de 24h fechada em ${dataHoraBR(new Date(expiraEm).toISOString())}.`
                        : "Sem mensagem recente do contato: a janela de 24h está fechada."}{" "}
                    Para retomar, envie um template aprovado.
                </p>
            </div>
            {templates.length ? (
                <div className="mt-2 flex flex-wrap items-center gap-2">
                    <select
                        value={template}
                        onChange={(event) => setTemplate(event.target.value)}
                        className="min-w-0 flex-1 rounded-lg border border-[#FDE68A] bg-white px-2.5 py-1.5 text-[0.78rem]"
                    >
                        <option value="">Escolher template</option>
                        {templates.map((item) => (
                            <option key={`${item.nome}-${item.idioma}`} value={item.nome}>
                                {item.nome} ({item.idioma})
                            </option>
                        ))}
                    </select>
                    <button
                        type="button"
                        onClick={enviar}
                        disabled={pending || !template}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#B45309] px-2.5 py-1.5 text-[0.76rem] font-semibold text-white disabled:opacity-60"
                    >
                        <Send className="h-3.5 w-3.5" />
                        {pending ? "Enviando..." : "Enviar template"}
                    </button>
                </div>
            ) : (
                <p className="mt-1.5 text-[0.74rem] text-[#92400E]">
                    Nenhum template aprovado cadastrado. Cadastre em Configurações &gt; WhatsApp.
                </p>
            )}
        </div>
    );
}