import { useEffect, useState } from "react";
import { CalendarCheck, CalendarClock, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { CALENDAR_CONNECTOR_ID } from "@/lib/calendar-config";
import { getGoogleAgenda } from "@/lib/calendar-fns";
import { dataHoraBR } from "@/lib/format";

export function GoogleCalendarCard({ orgId }) {
    const [status, setStatus] = useState(null);
    const [loading, setLoading] = useState(true);
    const [erro, setErro] = useState("");
    const [pending, setPending] = useState(false);

    const carregar = async () => {
        try {
            const resposta = await getGoogleAgenda({ data: { organization_id: orgId } });
            setStatus(resposta);
            setErro("");
        } catch (error) {
            setErro(error.message || "Não foi possível consultar a agenda");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (orgId) carregar();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [orgId]);

    const conectar = async () => {
        try {
            const url = await base44.connectors.connectAppUser(CALENDAR_CONNECTOR_ID);
            const popup = window.open(url, "_blank");
            const timer = setInterval(() => {
                if (!popup || popup.closed) {
                    clearInterval(timer);
                    carregar();
                }
            }, 600);
        } catch (error) {
            toast.error(error.message || "Não foi possível abrir a autorização do Google");
        }
    };

    const desconectar = async () => {
        setPending(true);
        try {
            await base44.connectors.disconnectAppUser(CALENDAR_CONNECTOR_ID);
            await carregar();
            toast.success("Conta do Google desconectada");
        } catch (error) {
            toast.error(error.message || "Não foi possível desconectar");
        } finally {
            setPending(false);
        }
    };

    const conectado = !!status?.conectado;

    return (
        <section className="rounded-xl border border-[#E2E8F0] bg-white p-4 md:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h2 className="font-display text-[1.05rem] font-bold text-[#0F172A]">Google Calendar</h2>
                    <p className="mt-0.5 max-w-md text-[0.8rem] leading-relaxed text-slate-500">
                        O agente consulta os horários livres e cria os eventos na agenda da empresa, respeitando duração,
                        intervalos e horário de funcionamento.
                    </p>
                </div>
                <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.72rem] font-medium ${conectado
                            ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]"
                            : "border-[#E2E8F0] bg-[#F8FAFC] text-slate-600"
                        }`}
                >
                    <CalendarCheck className="h-3.5 w-3.5" />
                    {loading ? "Verificando..." : conectado ? "Conectado" : "Não conectado"}
                </span>
            </div>

            {!loading && status && !status.configurado && (
                <p className="mt-3 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-[0.78rem] text-[#78350F]">
                    A integração está aguardando a aprovação do conector no workspace. Até lá, a agenda interna continua sendo
                    usada para calcular os horários.
                </p>
            )}

            {erro && (
                <p className="mt-3 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[0.78rem] text-[#B91C1C]">
                    {erro}
                </p>
            )}

            {status?.erro && (
                <p className="mt-3 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-[0.78rem] text-[#78350F]">
                    Google respondeu com erro: {status.erro}. Os horários seguem sendo calculados pela agenda interna.
                </p>
            )}

            {conectado && (
                <div className="mt-3 border-t border-[#E2E8F0] pt-3">
                    <p className="micro-label">Próximos compromissos</p>
                    {status.eventos?.length ? (
                        <ul className="mt-1.5 space-y-1.5">
                            {status.eventos.map((evento) => (
                                <li key={evento.id} className="flex items-center gap-2 text-[0.8rem] text-slate-600">
                                    <CalendarClock className="h-3.5 w-3.5 shrink-0 text-[#0D9488]" />
                                    <span className="truncate">{evento.titulo}</span>
                                    <span className="ml-auto shrink-0 text-[0.74rem] text-slate-400 tabular">
                                        {dataHoraBR(evento.inicio)}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="mt-1.5 text-[0.8rem] text-slate-500">Nenhum compromisso nos próximos 14 dias.</p>
                    )}
                </div>
            )}

            <div className="mt-3 flex flex-wrap gap-2">
                {conectado ? (
                    <>
                        <button
                            type="button"
                            onClick={carregar}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] px-3 py-2 text-[0.8rem] font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
                        >
                            <RefreshCw className="h-3.5 w-3.5" />
                            Atualizar
                        </button>
                        <button
                            type="button"
                            onClick={desconectar}
                            disabled={pending}
                            className="rounded-lg border border-[#FECACA] px-3 py-2 text-[0.8rem] font-medium text-[#B91C1C] hover:bg-[#FEF2F2] disabled:opacity-60"
                        >
                            {pending ? "Desconectando..." : "Desconectar conta"}
                        </button>
                    </>
                ) : (
                    <button
                        type="button"
                        onClick={conectar}
                        disabled={loading || (status && !status.configurado)}
                        className="rounded-lg bg-[#0D9488] px-3.5 py-2 text-[0.82rem] font-semibold text-white hover:bg-[#0F766E] disabled:opacity-60"
                    >
                        Conectar Google Calendar
                    </button>
                )}
            </div>
        </section>
    );
}