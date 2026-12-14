import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Building2, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { brl } from "@/lib/format";
import { fetchList } from "@/lib/queries";
import { runOperation } from "@/lib/server-fns";

export const Route = createFileRoute("/_authed/admin/clientes")({
    head: () => ({ meta: [{ title: "Clientes | ResultaAI" }] }),
    component: AdminClientes,
});

const VAZIO = {
    nome: "",
    nicho: "",
    tom_de_voz: "Claro e objetivo",
    horario_funcionamento: "Seg a Sex, 08:00 às 18:00",
    plano: "essencial",
    custo_funcionario_equivalente: 3500,
    valor_minimo_mensal: 500,
    agendamento_confirmado: 40,
    lead_qualificado: 10,
};

function AdminClientes() {
    const queryClient = useQueryClient();
    const [open, setOpen] = useState(false);
    const [form, setForm] = useState(VAZIO);
    const [pending, setPending] = useState(false);

    const { data: clientes = [], isLoading } = useQuery({
        queryKey: ["admin", "clientes"],
        queryFn: async () => {
            const orgs = await base44.entities.Organization.list({ sort: "created_date", limit: 100 });
            const lista = Array.isArray(orgs) ? orgs : orgs.items || [];
            const services = await fetchList("ServiceInstance", { tipo_servico: "atendimento_agendamento" }, { limit: 200 });
            return lista.map((org) => ({
                ...org,
                servico: services.find((item) => item.organization_id === org.id) || null,
            }));
        },
    });

    const set = (campo) => (event) => setForm((prev) => ({ ...prev, [campo]: event.target.value }));

    const criar = async () => {
        if (!form.nome.trim()) return;
        setPending(true);
        try {
            const org = await base44.entities.Organization.create({
                nome: form.nome.trim(),
                nicho: form.nicho.trim(),
                tom_de_voz: form.tom_de_voz,
                horario_funcionamento: form.horario_funcionamento,
                status: "ativo",
                plano: form.plano,
                custo_funcionario_equivalente: Number(form.custo_funcionario_equivalente) || 0,
                valor_minimo_mensal: Number(form.valor_minimo_mensal) || 0,
                precos: {
                    agendamento_confirmado: Number(form.agendamento_confirmado) || 0,
                    lead_qualificado: Number(form.lead_qualificado) || 0,
                    relatorio_entregue: 120,
                },
            });
            await base44.entities.ServiceInstance.create({
                organization_id: org.id,
                tipo_servico: "atendimento_agendamento",
                ativo: true,
                nivel_autonomia: "com_aprovacao",
                configuracoes: {},
            });
            await base44.entities.ServiceInstance.create({
                organization_id: org.id,
                tipo_servico: "relatorio_resultados",
                ativo: true,
                nivel_autonomia: "autonomo",
                configuracoes: {},
            });
            await queryClient.invalidateQueries({ queryKey: ["admin", "clientes"] });
            await queryClient.invalidateQueries({ queryKey: ["resultaai", "session"] });
            toast.success(`${org.nome} criada com os serviços ativos`);
            setForm(VAZIO);
            setOpen(false);
        } catch (error) {
            toast.error(error.message || "Não foi possível criar o cliente");
        } finally {
            setPending(false);
        }
    };

    const alternarServico = async (cliente) => {
        const ativo = cliente.servico ? cliente.servico.ativo !== false : true;
        try {
            await runOperation({
                data: {
                    acao: "pausar_servico",
                    organization_id: cliente.id,
                    payload: { ativo: !ativo, motivo: ativo ? "Pausado pela plataforma" : "" },
                },
            });
            await queryClient.invalidateQueries({ queryKey: ["admin", "clientes"] });
            toast.success(ativo ? "Serviço pausado" : "Serviço reativado");
        } catch (error) {
            toast.error(error.message || "Não foi possível alterar o serviço");
        }
    };

    return (
        <div className="mx-auto w-full max-w-[1100px] px-4 py-5 md:px-8 md:py-8">
            <header className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <p className="micro-label">Administração da plataforma</p>
                    <h1 className="mt-1 font-display text-[1.5rem] font-bold text-[#0F172A]">Clientes</h1>
                </div>
                <button
                    type="button"
                    onClick={() => setOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D9488] px-3 py-2 text-[0.82rem] font-semibold text-white hover:bg-[#0F766E]"
                >
                    <Plus className="h-4 w-4" />
                    Novo cliente
                </button>
            </header>

            <div className="mt-4 space-y-2">
                {isLoading && <p className="text-sm text-slate-500">Carregando clientes...</p>}
                {!isLoading && !clientes.length && (
                    <div className="rounded-xl border border-dashed border-[#E2E8F0] bg-white px-5 py-10 text-center">
                        <Building2 className="mx-auto h-6 w-6 text-slate-400" />
                        <p className="mt-2 text-[0.85rem] text-slate-500">Nenhum cliente cadastrado.</p>
                    </div>
                )}
                {clientes.map((cliente) => {
                    const ativo = cliente.servico ? cliente.servico.ativo !== false : false;
                    return (
                        <div key={cliente.id} className="rounded-xl border border-[#E2E8F0] bg-white p-4">
                            <div className="flex flex-wrap items-start justify-between gap-3">
                                <div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <p className="text-[0.9rem] font-semibold text-[#0F172A]">{cliente.nome}</p>
                                        <StatusBadge status={cliente.status} />
                                        <span className="rounded-full border border-[#E2E8F0] px-2 py-0.5 text-[0.68rem] capitalize text-slate-500">
                                            {cliente.plano}
                                        </span>
                                    </div>
                                    <p className="mt-1 text-[0.78rem] text-slate-500">
                                        {cliente.nicho || "Nicho não informado"} · mínimo {brl(cliente.valor_minimo_mensal || 0)}
                                    </p>
                                    <p className="mt-0.5 text-[0.75rem] text-slate-500">
                                        Atendimento: {ativo ? "ativo" : "pausado"} ·{" "}
                                        {cliente.servico?.nivel_autonomia === "autonomo"
                                            ? "autônomo"
                                            : cliente.servico?.nivel_autonomia === "apenas_sugestao"
                                                ? "apenas sugestão"
                                                : "com aprovação"}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => alternarServico(cliente)}
                                    className={`rounded-lg px-3 py-1.5 text-[0.76rem] font-semibold text-white ${ativo ? "bg-[#B91C1C] hover:bg-[#991B1B]" : "bg-[#0D9488] hover:bg-[#0F766E]"
                                        }`}
                                >
                                    {ativo ? "Pausar serviço" : "Ativar serviço"}
                                </button>
                            </div>
                        </div>
                    );
                })}
            </div>

            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Novo cliente</DialogTitle>
                    </DialogHeader>
                    <div className="grid gap-3 sm:grid-cols-2">
                        <div className="sm:col-span-2">
                            <Label htmlFor="nome">Nome da empresa</Label>
                            <Input id="nome" value={form.nome} onChange={set("nome")} placeholder="Ex.: Pet Shop Amigo Fiel" />
                        </div>
                        <div>
                            <Label htmlFor="nicho">Nicho</Label>
                            <Input id="nicho" value={form.nicho} onChange={set("nicho")} placeholder="Ex.: Pet shop" />
                        </div>
                        <div>
                            <Label htmlFor="plano">Plano</Label>
                            <select
                                id="plano"
                                value={form.plano}
                                onChange={set("plano")}
                                className="w-full rounded-md border border-[#E2E8F0] px-3 py-2 text-sm"
                            >
                                <option value="essencial">Essencial</option>
                                <option value="crescimento">Crescimento</option>
                                <option value="escala">Escala</option>
                            </select>
                        </div>
                        <div className="sm:col-span-2">
                            <Label htmlFor="tom">Tom de voz</Label>
                            <Input id="tom" value={form.tom_de_voz} onChange={set("tom_de_voz")} />
                        </div>
                        <div className="sm:col-span-2">
                            <Label htmlFor="horario">Horário de funcionamento</Label>
                            <Input id="horario" value={form.horario_funcionamento} onChange={set("horario_funcionamento")} />
                        </div>
                        <div>
                            <Label htmlFor="preco1">Preço por agendamento</Label>
                            <Input id="preco1" type="number" value={form.agendamento_confirmado} onChange={set("agendamento_confirmado")} />
                        </div>
                        <div>
                            <Label htmlFor="preco2">Preço por lead</Label>
                            <Input id="preco2" type="number" value={form.lead_qualificado} onChange={set("lead_qualificado")} />
                        </div>
                        <div>
                            <Label htmlFor="minimo">Mínimo mensal</Label>
                            <Input id="minimo" type="number" value={form.valor_minimo_mensal} onChange={set("valor_minimo_mensal")} />
                        </div>
                        <div>
                            <Label htmlFor="funcionario">Custo funcionário</Label>
                            <Input
                                id="funcionario"
                                type="number"
                                value={form.custo_funcionario_equivalente}
                                onChange={set("custo_funcionario_equivalente")}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setOpen(false)}>
                            Cancelar
                        </Button>
                        <Button onClick={criar} disabled={pending || !form.nome.trim()}>
                            {pending ? "Criando..." : "Criar cliente"}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    );
}