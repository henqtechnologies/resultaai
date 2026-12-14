import { useState } from "react";
import {
    Area,
    AreaChart,
    Bar,
    BarChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
} from "recharts";
import { cn } from "@/lib/utils";

const TICK = { fontSize: 11, fill: "#64748B" };

function ChartTooltip({ active, payload, label }) {
    if (!active || !payload?.length) return null;
    return (
        <div className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 shadow-sm">
            <p className="text-[0.7rem] font-semibold uppercase tracking-wide text-slate-500">{label}</p>
            {payload.map((entry) => (
                <p key={entry.dataKey} className="mt-0.5 text-[0.78rem] text-slate-700">
                    <span className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ background: entry.color }} />
                    {entry.name}: <strong className="tabular">{entry.value}</strong>
                </p>
            ))}
        </div>
    );
}

export function ResultsChart({ serie }) {
    const [mode, setMode] = useState("area");

    return (
        <section className="h-full rounded-xl border border-[#E2E8F0] bg-white p-4 md:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h2 className="font-display text-[1.05rem] font-bold text-[#0F172A]">Resultados por dia</h2>
                    <p className="mt-0.5 text-[0.78rem] text-slate-500">Agendamentos confirmados e leads qualificados no mês</p>
                </div>
                <div className="flex rounded-lg border border-[#E2E8F0] p-0.5">
                    {[
                        { key: "area", label: "Área" },
                        { key: "bar", label: "Barras" },
                    ].map((option) => (
                        <button
                            key={option.key}
                            type="button"
                            onClick={() => setMode(option.key)}
                            className={cn(
                                "rounded-md px-2.5 py-1 text-[0.72rem] font-medium transition",
                                mode === option.key ? "bg-[#0F172A] text-white" : "text-slate-500 hover:text-slate-800"
                            )}
                        >
                            {option.label}
                        </button>
                    ))}
                </div>
            </div>

            <div className="mt-4 h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                    {mode === "area" ? (
                        <AreaChart data={serie} margin={{ top: 4, right: 4, bottom: 0, left: -22 }}>
                            <defs>
                                <linearGradient id="gradAgendamentos" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor="#0D9488" stopOpacity={0.35} />
                                    <stop offset="100%" stopColor="#0D9488" stopOpacity={0.02} />
                                </linearGradient>
                                <linearGradient id="gradLeads" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor="#38BDF8" stopOpacity={0.3} />
                                    <stop offset="100%" stopColor="#38BDF8" stopOpacity={0.02} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="#EEF2F6" vertical={false} />
                            <XAxis dataKey="dia" tick={TICK} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                            <YAxis tick={TICK} axisLine={false} tickLine={false} allowDecimals={false} width={40} />
                            <Tooltip content={<ChartTooltip />} />
                            <Area
                                type="monotone"
                                dataKey="agendamentos"
                                name="Agendamentos"
                                stroke="#0D9488"
                                strokeWidth={2}
                                fill="url(#gradAgendamentos)"
                            />
                            <Area
                                type="monotone"
                                dataKey="leads"
                                name="Leads"
                                stroke="#38BDF8"
                                strokeWidth={2}
                                fill="url(#gradLeads)"
                            />
                        </AreaChart>
                    ) : (
                        <BarChart data={serie} margin={{ top: 4, right: 4, bottom: 0, left: -22 }}>
                            <CartesianGrid strokeDasharray="3 3" stroke="#EEF2F6" vertical={false} />
                            <XAxis dataKey="dia" tick={TICK} axisLine={false} tickLine={false} interval="preserveStartEnd" />
                            <YAxis tick={TICK} axisLine={false} tickLine={false} allowDecimals={false} width={40} />
                            <Tooltip content={<ChartTooltip />} />
                            <Bar dataKey="agendamentos" name="Agendamentos" fill="#0D9488" radius={[3, 3, 0, 0]} />
                            <Bar dataKey="leads" name="Leads" fill="#7DD3FC" radius={[3, 3, 0, 0]} />
                        </BarChart>
                    )}
                </ResponsiveContainer>
            </div>
        </section>
    );
}