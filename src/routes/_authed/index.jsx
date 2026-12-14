import { Link, createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { MetricCard } from "@/components/dashboard/MetricCard";
import { QuickSimulator } from "@/components/dashboard/QuickSimulator";
import { RecentResults } from "@/components/dashboard/RecentResults";
import { ResultsChart } from "@/components/dashboard/ResultsChart";
import { ValueBanner } from "@/components/dashboard/ValueBanner";
import { useDashboardData } from "@/components/dashboard/useDashboardData";
import { useOrg } from "@/components/layout/OrgContext";
import { brl } from "@/lib/format";
import { runOperation } from "@/lib/server-fns";

export const Route = createFileRoute("/_authed/")({
    head: () => ({ meta: [{ title: "Dashboard | ResultaAI" }] }),
    component: DashboardPage,
});

function DashboardPage() {
    const { user, org } = useOrg();
    const { data, service, isLoading, refetch } = useDashboardData(org?.id, org);
    const [pending, setPending] = useState(false);
    const ativo = service ? service.ativo !== false : true;

    const alternarAgente = async () => {
        if (!org?.id) return;
        setPending(true);
        try {
            await runOperation({
                data: {
                    acao: "pausar_servico",
                    organization_id: org.id,
                    payload: { ativo: !ativo, motivo: ativo ? "Pausado no dashboard" : "" },
                },
            });
            await refetch();
            toast.success(ativo ? "Agente pausado imediatamente" : "Agente reativado");
        } catch (error) {
            toast.error(error.message || "Não foi possível alterar o agente");
        } finally {
            setPending(false);
        }
    };

    return (
        <div className="mx-auto w-full max-w-[1400px] space-y-4 px-4 py-5 md:space-y-5 md:px-8 md:py-8">
            <ValueBanner
                nome={(user?.full_name || "").split(" ")[0] || "bem-vindo"}
                orgNome={org?.nome || "Empresa"}
                ativo={ativo}
                onToggle={alternarAgente}
                disabled={pending}
                valorEntregue={data.valorEntregue}
                economia={data.economia}
                mesLabel={data.mesLabel}
            />

            <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 md:mx-0 md:px-0 xl:grid xl:grid-cols-4 xl:gap-4 xl:overflow-visible">
                <div className="w-[78%] shrink-0 snap-start sm:w-[48%] xl:w-auto">
                    <MetricCard
                        label="Agendamentos confirmados"
                        value={isLoading ? "—" : data.agendamentos}
                        variacao={isLoading ? undefined : data.varAgendamentos}
                        hint="vs. mesmo período do mês anterior"
                    />
                </div>
                <div className="w-[78%] shrink-0 snap-start sm:w-[48%] xl:w-auto">
                    <MetricCard
                        label="Leads qualificados"
                        value={isLoading ? "—" : data.leads}
                        variacao={isLoading ? undefined : data.varLeads}
                        hint="vs. mesmo período do mês anterior"
                    />
                </div>
                <div className="w-[78%] shrink-0 snap-start sm:w-[48%] xl:w-auto">
                    <MetricCard
                        label="Fatura estimada no mês"
                        value={isLoading ? "—" : brl(data.fatura)}
                        hint={`${data.cobraveis} resultados cobráveis`}
                    />
                </div>
                <div className="w-[78%] shrink-0 snap-start sm:w-[48%] xl:w-auto">
                    <MetricCard label="Economia estimada" value={isLoading ? "—" : brl(data.economia)} hint="vs. contratar um funcionário">
                        <Link to="/servico" className="mt-2 inline-block text-[0.72rem] font-medium text-[#0D9488] hover:underline">
                            Ajustar base de comparação
                        </Link>
                    </MetricCard>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                <div className="lg:col-span-2">
                    <ResultsChart serie={data.serie} />
                </div>
                <QuickSimulator autonomia={service?.nivel_autonomia} ativo={ativo} />
            </div>

            <RecentResults items={data.recentes} />
        </div>
    );
}