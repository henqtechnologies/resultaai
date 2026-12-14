import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { CalendarDays, List } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/common/StatusBadge";
import { AgendaCalendar } from "@/components/agenda/AgendaCalendar";
import { useOrg } from "@/components/layout/OrgContext";
import { dataBR, horaBR, STATUS_AGENDAMENTO } from "@/lib/format";
import { useOrgList } from "@/lib/queries";
import { runOperation } from "@/lib/server-fns";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authed/agenda")({
    head: () => ({ meta: [{ title: "Agenda | ResultaAI" }] }),
    component: AgendaPage,
});

const chave = (date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

function AgendaPage() {
    const { org } = useOrg();
    const queryClient = useQueryClient();
    const [modo, setModo] = useState("lista");
    const [dia, setDia] = useState("");
    const [pending, setPending] = useState("");

    const { data: agendamentos = [], isLoading } = useOrgList(
        "Appointment",
        org?.id,
        {},
        { sort: "data_hora", limit: 200 }
    );

    const lista = useMemo(() => {
        const filtrados = dia ? agendamentos.filter((item) => chave(new Date(item.data_hora)) === dia) : agendamentos;
        return filtrados.slice().sort((a, b) => new Date(a.data_hora) - new Date(b.data_hora));
    }, [agendamentos, dia]);

    const pendentes = agendamentos.filter((item) => item.status === "pendente_aprovacao");

    const grupos = useMemo(() => {
        const map = new Map();
        lista.forEach((item) => {
            const key = dataBR(item.data_hora);
            if (!map.has(key)) map.set(key, []);
            map.get(key).push(item);
        });
        return Array.from(map.entries());
    }, [lista]);

    const atualizar = async (acao, appointment, status, mensagem) => {
        setPending(appointment.id);
        try {
            await runOperation({
                data: {
                    acao,
                    organization_id: org.id,
                    payload: { appointment_id: appointment.id, status },
                },
            });
            await queryClient.invalidateQueries({ queryKey: ["Appointment"] });
            await queryClient.invalidateQueries({ queryKey: ["dash"] });
            toast.success(mensagem);
        } catch (error) {
            toast.error(error.message || "Não foi possível atualizar o agendamento");
        } finally {
            setPending("");
        }
    };

    return (
        <div className="mx-auto w-full max-w-[1100px] px-4 py-5 md:px-8 md:py-8">
            <header className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h1 className="font-display text-[1.5rem] font-bold text-[#0F172A]">Agenda</h1>
                    <p className="mt-1 text-[0.85rem] text-slate-500">
                        Horários criados pelo agente. Marque presença para confirmar o resultado.
                    </p>
                </div>
                <div className="flex rounded-lg border border-[#E2E8F0] bg-white p-0.5">
                    {[
                        { key: "lista", label: "Lista", icon: List },
                        { key: "calendario", label: "Calendário", icon: CalendarDays },
                    ].map((option) => {
                        const Icon = option.icon;
                        return (
                            <button
                                key={option.key}
                                type="button"
                                onClick={() => setModo(option.key)}
                                className={cn(
                                    "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[0.76rem] font-medium transition",
                                    modo === option.key ? "bg-[#0F172A] text-white" : "text-slate-500"
                                )}
                            >
                                <Icon className="h-3.5 w-3.5" />
                                {option.label}
                            </button>
                        );
                    })}
                </div>
            </header>

            {pendentes.length > 0 && (
                <section className="mt-4 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-4">
                    <p className="text-[0.72rem] font-semibold uppercase tracking-[0.08em] text-[#B45309]">
                        {pendentes.length} agendamento(s) aguardando sua aprovação
                    </p>
                    <div className="mt-2 space-y-2">
                        {pendentes.map((item) => (
                            <div key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-3 py-2">
                                <div>
                                    <p className="text-[0.84rem] font-medium text-[#0F172A]">{item.contact_nome}</p>
                                    <p className="text-[0.75rem] text-slate-500">
                                        {dataBR(item.data_hora)} às {horaBR(item.data_hora)} · {item.servico}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    disabled={pending === item.id}
                                    onClick={() => atualizar("aprovar_agendamento", item, null, "Agendamento aprovado")}
                                    className="rounded-lg bg-[#0D9488] px-3 py-1.5 text-[0.76rem] font-semibold text-white disabled:opacity-60"
                                >
                                    Aprovar
                                </button>
                            </div>
                        ))}
                    </div>
                </section>
            )}

            {modo === "calendario" && (
                <div className="mt-4">
                    <AgendaCalendar appointments={agendamentos} selectedDay={dia} onSelectDay={setDia} />
                </div>
            )}

            <div className="mt-4 space-y-5">
                {isLoading && <p className="text-sm text-slate-500">Carregando agenda...</p>}
                {!isLoading && !grupos.length && (
                    <p className="rounded-xl border border-dashed border-[#E2E8F0] bg-white px-5 py-10 text-center text-[0.85rem] text-slate-500">
                        Nenhum agendamento para este filtro.
                    </p>
                )}
                {grupos.map(([data, itens]) => (
                    <section key={data}>
                        <h2 className="mb-2 text-[0.72rem] font-semibold uppercase tracking-[0.08em] text-slate-500">{data}</h2>
                        <div className="space-y-2">
                            {itens.map((item) => (
                                <div
                                    key={item.id}
                                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3"
                                >
                                    <div className="flex items-start gap-3">
                                        <div className="w-14 shrink-0 text-[0.9rem] font-bold text-[#0F172A] tabular">
                                            {horaBR(item.data_hora)}
                                        </div>
                                        <div>
                                            <p className="text-[0.86rem] font-semibold text-[#0F172A]">{item.contact_nome}</p>
                                            <p className="text-[0.76rem] text-slate-500">{item.servico}</p>
                                        </div>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <StatusBadge status={item.status} />
                                        {item.status !== "compareceu" && item.status !== "cancelado" && (
                                            <select
                                                value=""
                                                disabled={pending === item.id}
                                                onChange={(event) =>
                                                    atualizar("atualizar_agendamento", item, event.target.value, "Agendamento atualizado")
                                                }
                                                className="rounded-lg border border-[#E2E8F0] bg-white px-2 py-1.5 text-[0.75rem] text-slate-600"
                                            >
                                                <option value="">Alterar status</option>
                                                <option value="compareceu">Compareceu</option>
                                                <option value="confirmado">Confirmado</option>
                                                <option value="faltou">Faltou</option>
                                                <option value="cancelado">Cancelado</option>
                                            </select>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>
                ))}
            </div>

            <p className="mt-6 text-[0.72rem] text-slate-400">
                Status disponíveis: {Object.values(STATUS_AGENDAMENTO).join(" · ")}
            </p>
        </div>
    );
}