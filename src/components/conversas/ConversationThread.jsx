import { cn } from "@/lib/utils";
import { dataHoraBR } from "@/lib/format";

const ESTILO = {
    contato: "bg-white border border-[#E2E8F0] text-[#0F172A]",
    agente: "bg-[#F0FDFA] border border-[#99F6E4] text-[#0F172A]",
    humano: "bg-[#EFF6FF] border border-[#BFDBFE] text-[#0F172A]",
    sugestao: "bg-[#FFFBEB] border border-dashed border-[#FDE68A] text-[#78350F]",
};

const ROTULO = {
    contato: "Contato",
    agente: "Agente",
    humano: "Atendente",
    sugestao: "Sugestão do agente",
};

export function ConversationThread({ messages }) {
    if (!messages.length) {
        return <p className="py-8 text-center text-[0.85rem] text-slate-500">Nenhuma mensagem nesta conversa.</p>;
    }

    return (
        <div className="space-y-3">
            {messages.map((message) => {
                const doContato = message.remetente === "contato";
                return (
                    <div key={message.id} className={cn("flex", doContato ? "justify-start" : "justify-end")}>
                        <div className="max-w-[86%] md:max-w-[75%]">
                            <p
                                className={cn(
                                    "mb-1 text-[0.68rem] font-medium uppercase tracking-[0.06em] text-slate-400",
                                    doContato ? "text-left" : "text-right"
                                )}
                            >
                                {ROTULO[message.remetente] || message.remetente} · {dataHoraBR(message.data_hora)}
                            </p>
                            <div className={cn("rounded-xl px-3.5 py-2.5 text-[0.85rem] leading-relaxed", ESTILO[message.remetente])}>
                                {message.conteudo}
                            </div>
                        </div>
                    </div>
                );
            })}
        </div>
    );
}