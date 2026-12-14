import { Link } from "@tanstack/react-router";
import { ArrowRight, FlaskConical } from "lucide-react";
import { AUTONOMIA } from "@/lib/format";

export function QuickSimulator({ autonomia, ativo }) {
    return (
        <section className="flex h-full flex-col rounded-xl border border-[#E2E8F0] bg-white p-4 md:p-5">
            <div className="flex items-center gap-2">
                <span className="rounded-md bg-[#F0FDFA] p-1.5 text-[#0F766E]">
                    <FlaskConical className="h-4 w-4" />
                </span>
                <h2 className="font-display text-[1.05rem] font-bold text-[#0F172A]">Testar o agente</h2>
            </div>
            <p className="mt-2 text-[0.8rem] leading-relaxed text-slate-500">
                Escreva como se fosse um contato e veja o agente responder, qualificar e agendar em tempo real.
            </p>

            <div className="mt-3 flex-1 rounded-lg border border-dashed border-[#E2E8F0] bg-[#F8FAFC] p-3">
                <p className="text-[0.78rem] leading-relaxed text-slate-500">
                    "Oi, queria marcar um horário essa semana. Vocês têm quinta pela manhã?"
                </p>
            </div>

            <Link
                to="/simulador"
                className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0D9488] px-3 py-2.5 text-[0.82rem] font-semibold text-white transition hover:bg-[#0F766E]"
            >
                Abrir simulador de WhatsApp
                <ArrowRight className="h-4 w-4" />
            </Link>

            <div className="mt-4 border-t border-[#E2E8F0] pt-3">
                <p className="text-[0.7rem] uppercase tracking-[0.08em] text-slate-500">Modo de autonomia</p>
                <p className="mt-1 text-[0.82rem] font-medium text-[#0F172A]">
                    {AUTONOMIA[autonomia] || "Não configurado"} {ativo ? "" : "· agente pausado"}
                </p>
                <p className="mt-1 text-[0.74rem] leading-snug text-slate-500">
                    Janela de contestação de 7 dias após a confirmação de cada resultado.
                </p>
            </div>
        </section>
    );
}