import { Switch } from "@/components/ui/switch";
import { brl } from "@/lib/format";

export function ValueBanner({ nome, orgNome, ativo, onToggle, valorEntregue, economia, mesLabel }) {
    return (
        <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-[#0F766E] via-[#0D9488] to-[#0B4F55] p-5 text-white md:p-7">
            <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full border border-white/25 bg-white/10 px-2.5 py-0.5 text-[0.7rem] font-medium">
                            {orgNome}
                        </span>
                        <span className="flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-2.5 py-0.5 text-[0.7rem] font-medium">
                            <span className={`h-1.5 w-1.5 rounded-full ${ativo ? "bg-[#6EE7B7]" : "bg-[#FCA5A5]"}`} />
                            {ativo ? "Agente ativo" : "Agente pausado"}
                        </span>
                        <span className="text-[0.7rem] uppercase tracking-[0.1em] text-teal-100/80">{mesLabel}</span>
                    </div>
                    <h1 className="mt-3 font-display text-[1.45rem] font-bold leading-tight md:text-[1.9rem]">
                        Olá, {nome}. Este mês a ResultaAI entregou{" "}
                        <span className="tabular whitespace-nowrap">{brl(valorEntregue)}</span> em resultados.
                    </h1>
                    <p className="mt-2 max-w-2xl text-[0.85rem] leading-relaxed text-teal-50/90">
                        Com economia estimada de <strong className="font-semibold text-white">{brl(economia)}</strong> frente a
                        contratar um funcionário para executar o mesmo processo.
                    </p>
                </div>

                <div className="flex shrink-0 items-center gap-3 rounded-xl border border-white/20 bg-white/10 px-3.5 py-2.5">
                    <div>
                        <p className="text-[0.68rem] uppercase tracking-[0.1em] text-teal-100/80">Operação</p>
                        <p className="text-[0.82rem] font-semibold">{ativo ? "Operando" : "Pausada"}</p>
                    </div>
                    <Switch checked={ativo} onCheckedChange={onToggle} aria-label="Ligar ou pausar o agente" />
                </div>
            </div>
        </section>
    );
}