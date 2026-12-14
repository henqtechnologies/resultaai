import { Link, createFileRoute } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { GoogleCalendarCard } from "@/components/calendar/GoogleCalendarCard";
import { useOrg } from "@/components/layout/OrgContext";
import { useDashboardData } from "@/components/dashboard/useDashboardData";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { brl } from "@/lib/format";
import { runOperation } from "@/lib/server-fns";

export const Route = createFileRoute("/_authed/servico")({
    head: () => ({ meta: [{ title: "Configurações do serviço | ResultaAI" }] }),
    component: ServicoPage,
});

const DIAS_SEMANA = [
    { valor: 1, label: "Seg" },
    { valor: 2, label: "Ter" },
    { valor: 3, label: "Qua" },
    { valor: 4, label: "Qui" },
    { valor: 5, label: "Sex" },
    { valor: 6, label: "Sáb" },
    { valor: 0, label: "Dom" },
];

const AUTONOMIAS = [
    { value: "autonomo", label: "Autônomo — agenda e registra sozinho" },
    { value: "com_aprovacao", label: "Com aprovação — agenda como pendente" },
    { value: "apenas_sugestao", label: "Apenas sugestão — operador aprova a resposta" },
];

function ServicoPage() {
    const { org } = useOrg();
    const queryClient = useQueryClient();
    const { service, refetch } = useDashboardData(org?.id, org);
    const [pending, setPending] = useState(false);
    const [pausar, setPausar] = useState(false);
    const [form, setForm] = useState({
        tom_de_voz: "",
        horario_funcionamento: "",
        nivel_autonomia: "autonomo",
        custo_funcionario_equivalente: "",
        valor_minimo_mensal: "",
        agendamento_confirmado: "",
        lead_qualificado: "",
        relatorio_entregue: "",
        hora_inicio: "09:00",
        hora_fim: "18:00",
        duracao_minutos: 40,
        intervalo_minutos: 10,
        dias_semana: [1, 2, 3, 4, 5],
    });

    useEffect(() => {
        if (!org) return;
        setForm((prev) => ({
            ...prev,
            tom_de_voz: org.tom_de_voz || "",
            horario_funcionamento: org.horario_funcionamento || "",
            custo_funcionario_equivalente: org.custo_funcionario_equivalente ?? "",
            valor_minimo_mensal: org.valor_minimo_mensal ?? "",
            agendamento_confirmado: org.precos?.agendamento_confirmado ?? "",
            lead_qualificado: org.precos?.lead_qualificado ?? "",
            relatorio_entregue: org.precos?.relatorio_entregue ?? "",
        }));
    }, [org]);

    useEffect(() => {
        if (!service) return;
        const cfg = service.configuracoes || {};
        setForm((prev) => ({
            ...prev,
            nivel_autonomia: service.nivel_autonomia || "autonomo",
            hora_inicio: cfg.hora_inicio || "09:00",
            hora_fim: cfg.hora_fim || "18:00",
            duracao_minutos: cfg.duracao_minutos ?? 40,
            intervalo_minutos: cfg.intervalo_minutos ?? 10,
            dias_semana: Array.isArray(cfg.dias_semana) && cfg.dias_semana.length ? cfg.dias_semana : [1, 2, 3, 4, 5],
        }));
    }, [service]);

    const ativo = service ? service.ativo !== false : true;
    const set = (campo) => (event) => setForm((prev) => ({ ...prev, [campo]: event.target.value }));

    const alternarDia = (valor) =>
        setForm((prev) => ({
            ...prev,
            dias_semana: prev.dias_semana.includes(valor)
                ? prev.dias_semana.filter((dia) => dia !== valor)
                : [...prev.dias_semana, valor].sort((a, b) => a - b),
        }));

    const salvar = async () => {
        setPending(true);
        try {
            await runOperation({
                data: {
                    acao: "atualizar_servico",
                    organization_id: org.id,
                    payload: {
                        tom_de_voz: form.tom_de_voz,
                        horario_funcionamento: form.horario_funcionamento,
                        nivel_autonomia: form.nivel_autonomia,
                        custo_funcionario_equivalente: Number(form.custo_funcionario_equivalente) || 0,
                        valor_minimo_mensal: Number(form.valor_minimo_mensal) || 0,
                        precos: {
                            agendamento_confirmado: Number(form.agendamento_confirmado) || 0,
                            lead_qualificado: Number(form.lead_qualificado) || 0,
                            relatorio_entregue: Number(form.relatorio_entregue) || 0,
                        },
                        configuracoes: {
                            hora_inicio: form.hora_inicio,
                            hora_fim: form.hora_fim,
                            duracao_minutos: Number(form.duracao_minutos) || 40,
                            intervalo_minutos: Number(form.intervalo_minutos) || 0,
                            dias_semana: form.dias_semana,
                        },
                    },
                },
            });
            await refetch();
            await queryClient.invalidateQueries({ queryKey: ["resultaai", "session"] });
            toast.success("Configurações salvas");
        } catch (error) {
            toast.error(error.message || "Não foi possível salvar");
        } finally {
            setPending(false);
        }
    };

    const alternarAgente = async () => {
        setPending(true);
        try {
            await runOperation({
                data: {
                    acao: "pausar_servico",
                    organization_id: org.id,
                    payload: { ativo: !ativo, motivo: ativo ? "Pausado pelo gestor" : "" },
                },
            });
            await refetch();
            toast.success(ativo ? "Agente pausado imediatamente" : "Agente reativado");
            setPausar(false);
        } catch (error) {
            toast.error(error.message || "Não foi possível alterar o agente");
        } finally {
            setPending(false);
        }
    };

    return (
        <div className="mx-auto w-full max-w-[900px] space-y-4 px-4 py-5 md:px-8 md:py-8">
            <header>
                <h1 className="font-display text-[1.5rem] font-bold text-[#0F172A]">Configurações do serviço</h1>
                <p className="mt-1 text-[0.85rem] text-slate-500">
                    Como o agente fala, quando atende e quanto pode decidir sozinho.
                </p>
            </header>

            <section
                className={`rounded-xl border p-4 ${ativo ? "border-[#A7F3D0] bg-[#ECFDF5]" : "border-[#FECACA] bg-[#FEF2F2]"}`}
            >
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <p className="text-[0.7rem] font-semibold uppercase tracking-[0.08em] text-slate-600">Estado do agente</p>
                        <p className="mt-0.5 font-display text-[1.1rem] font-bold text-[#0F172A]">
                            {ativo ? "Ativo, respondendo contatos" : "Pausado, sem respostas automáticas"}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => setPausar(true)}
                        disabled={pending}
                        className={`rounded-lg px-3.5 py-2 text-[0.82rem] font-semibold text-white disabled:opacity-60 ${ativo ? "bg-[#B91C1C] hover:bg-[#991B1B]" : "bg-[#0D9488] hover:bg-[#0F766E]"
                            }`}
                    >
                        {ativo ? "Pausar agente" : "Reativar agente"}
                    </button>
                </div>
            </section>

            <section className="rounded-xl border border-[#E2E8F0] bg-white p-4 md:p-5">
                <h2 className="font-display text-[1.05rem] font-bold text-[#0F172A]">Atendimento</h2>
                <div className="mt-3 grid gap-3 md:grid-cols-2">
                    <div>
                        <Label htmlFor="tom">Tom de voz</Label>
                        <Input id="tom" value={form.tom_de_voz} onChange={set("tom_de_voz")} placeholder="Acolhedor, claro e objetivo" />
                    </div>
                    <div>
                        <Label htmlFor="horario">Horário de funcionamento</Label>
                        <Input
                            id="horario"
                            value={form.horario_funcionamento}
                            onChange={set("horario_funcionamento")}
                            placeholder="Seg a Sex, 08:00 às 18:00"
                        />
                    </div>
                    <div className="md:col-span-2">
                        <Label>Nível de autonomia</Label>
                        <Select
                            value={form.nivel_autonomia}
                            onValueChange={(value) => setForm((prev) => ({ ...prev, nivel_autonomia: value }))}
                        >
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {AUTONOMIAS.map((item) => (
                                    <SelectItem key={item.value} value={item.value}>
                                        {item.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            </section>

            <section className="rounded-xl border border-[#E2E8F0] bg-white p-4 md:p-5">
                <h2 className="font-display text-[1.05rem] font-bold text-[#0F172A]">Agenda e duração</h2>
                <p className="mt-0.5 text-[0.8rem] text-slate-500">
                    O agente só oferece horários dentro desta janela, com a duração e o intervalo definidos aqui.
                </p>
                <div className="mt-3 grid gap-3 md:grid-cols-4">
                    <div>
                        <Label htmlFor="hora_inicio">Início</Label>
                        <Input id="hora_inicio" type="time" value={form.hora_inicio} onChange={set("hora_inicio")} />
                    </div>
                    <div>
                        <Label htmlFor="hora_fim">Fim</Label>
                        <Input id="hora_fim" type="time" value={form.hora_fim} onChange={set("hora_fim")} />
                    </div>
                    <div>
                        <Label htmlFor="duracao">Duração (min)</Label>
                        <Input
                            id="duracao"
                            type="number"
                            min="10"
                            step="5"
                            value={form.duracao_minutos}
                            onChange={set("duracao_minutos")}
                        />
                    </div>
                    <div>
                        <Label htmlFor="intervalo">Intervalo (min)</Label>
                        <Input
                            id="intervalo"
                            type="number"
                            min="0"
                            step="5"
                            value={form.intervalo_minutos}
                            onChange={set("intervalo_minutos")}
                        />
                    </div>
                </div>
                <div className="mt-3">
                    <Label>Dias de atendimento</Label>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {DIAS_SEMANA.map((dia) => (
                            <button
                                key={dia.valor}
                                type="button"
                                onClick={() => alternarDia(dia.valor)}
                                className={`rounded-lg border px-2.5 py-1.5 text-[0.76rem] font-medium transition ${form.dias_semana.includes(dia.valor)
                                        ? "border-[#0D9488] bg-[#F0FDFA] text-[#0F766E]"
                                        : "border-[#E2E8F0] bg-white text-slate-500"
                                    }`}
                            >
                                {dia.label}
                            </button>
                        ))}
                    </div>
                </div>
            </section>

            <GoogleCalendarCard orgId={org.id} />

            <section className="rounded-xl border border-[#E2E8F0] bg-white p-4 md:p-5">
                <h2 className="font-display text-[1.05rem] font-bold text-[#0F172A]">Preço por resultado</h2>
                <p className="mt-0.5 text-[0.8rem] text-slate-500">
                    Valor cobrado por cada resultado entregue. {brl(org?.valor_minimo_mensal || 0)} de mínimo mensal.
                </p>
                <div className="mt-3 grid gap-3 md:grid-cols-3">
                    <div>
                        <Label htmlFor="p1">Agendamento confirmado</Label>
                        <Input id="p1" type="number" min="0" step="1" value={form.agendamento_confirmado} onChange={set("agendamento_confirmado")} />
                    </div>
                    <div>
                        <Label htmlFor="p2">Lead qualificado</Label>
                        <Input id="p2" type="number" min="0" step="1" value={form.lead_qualificado} onChange={set("lead_qualificado")} />
                    </div>
                    <div>
                        <Label htmlFor="p3">Relatório entregue</Label>
                        <Input id="p3" type="number" min="0" step="1" value={form.relatorio_entregue} onChange={set("relatorio_entregue")} />
                    </div>
                    <div>
                        <Label htmlFor="minimo">Valor mínimo mensal</Label>
                        <Input id="minimo" type="number" min="0" step="1" value={form.valor_minimo_mensal} onChange={set("valor_minimo_mensal")} />
                    </div>
                    <div className="md:col-span-2">
                        <Label htmlFor="funcionario">Custo de um funcionário equivalente</Label>
                        <Input
                            id="funcionario"
                            type="number"
                            min="0"
                            step="100"
                            value={form.custo_funcionario_equivalente}
                            onChange={set("custo_funcionario_equivalente")}
                        />
                        <p className="mt-1 text-[0.72rem] text-slate-500">Usado para calcular a economia exibida no dashboard.</p>
                    </div>
                </div>
            </section>

            <section className="rounded-xl border border-[#E2E8F0] bg-white p-4 md:p-5">
                <h2 className="font-display text-[1.05rem] font-bold text-[#0F172A]">Canal de atendimento</h2>
                <p className="mt-0.5 text-[0.8rem] leading-relaxed text-slate-500">
                    Conecte o número oficial da empresa pela WhatsApp Business Cloud API, com credenciais criptografadas,
                    janela de 24 horas e templates aprovados.
                </p>
                <Link
                    to="/whatsapp"
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] px-3 py-2 text-[0.8rem] font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
                >
                    Configurar WhatsApp
                </Link>
            </section>

            <div className="flex justify-end">
                <button
                    type="button"
                    onClick={salvar}
                    disabled={pending}
                    className="rounded-lg bg-[#0D9488] px-4 py-2.5 text-[0.85rem] font-semibold text-white hover:bg-[#0F766E] disabled:opacity-60"
                >
                    {pending ? "Salvando..." : "Salvar configurações"}
                </button>
            </div>

            <AlertDialog open={pausar} onOpenChange={setPausar}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{ativo ? "Pausar o agente agora?" : "Reativar o agente?"}</AlertDialogTitle>
                        <AlertDialogDescription>
                            {ativo
                                ? "O agente para de responder imediatamente. As conversas em andamento ficam aguardando um atendente humano."
                                : "O agente volta a responder novos contatos com a base de conhecimento atual."}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={alternarAgente} disabled={pending}>
                            {ativo ? "Pausar agente" : "Reativar"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}