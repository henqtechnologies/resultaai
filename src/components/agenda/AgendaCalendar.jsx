import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

const SEMANA = ["D", "S", "T", "Q", "Q", "S", "S"];
const MESES = [
    "janeiro",
    "fevereiro",
    "março",
    "abril",
    "maio",
    "junho",
    "julho",
    "agosto",
    "setembro",
    "outubro",
    "novembro",
    "dezembro",
];

const chave = (date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

export function AgendaCalendar({ appointments, selectedDay, onSelectDay }) {
    const today = new Date();
    const [month, setMonth] = useState(new Date(today.getFullYear(), today.getMonth(), 1));

    const counts = new Map();
    appointments.forEach((item) => {
        const key = chave(new Date(item.data_hora));
        counts.set(key, (counts.get(key) || 0) + 1);
    });

    const firstWeekday = month.getDay();
    const daysInMonth = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(month.getFullYear(), month.getMonth(), d));

    return (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
            <div className="flex items-center justify-between">
                <p className="font-display text-[0.95rem] font-bold capitalize text-[#0F172A]">
                    {MESES[month.getMonth()]} de {month.getFullYear()}
                </p>
                <div className="flex gap-1">
                    <button
                        type="button"
                        onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
                        className="rounded-md border border-[#E2E8F0] p-1.5 text-slate-600 hover:bg-[#F8FAFC]"
                    >
                        <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                        type="button"
                        onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
                        className="rounded-md border border-[#E2E8F0] p-1.5 text-slate-600 hover:bg-[#F8FAFC]"
                    >
                        <ChevronRight className="h-4 w-4" />
                    </button>
                </div>
            </div>

            <div className="mt-3 grid grid-cols-7 gap-1 text-center">
                {SEMANA.map((dia, i) => (
                    <span key={`${dia}-${i}`} className="text-[0.65rem] font-semibold uppercase text-slate-400">
                        {dia}
                    </span>
                ))}
                {cells.map((date, index) => {
                    if (!date) return <span key={`empty-${index}`} />;
                    const key = chave(date);
                    const total = counts.get(key) || 0;
                    const isToday = key === chave(today);
                    const isSelected = key === selectedDay;
                    return (
                        <button
                            key={key}
                            type="button"
                            onClick={() => onSelectDay(isSelected ? "" : key)}
                            className={cn(
                                "flex aspect-square flex-col items-center justify-center rounded-lg border text-[0.78rem] transition",
                                isSelected
                                    ? "border-[#0D9488] bg-[#0D9488] text-white"
                                    : total
                                        ? "border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E] hover:border-[#0D9488]"
                                        : "border-transparent text-slate-600 hover:bg-[#F8FAFC]",
                                isToday && !isSelected && "border-[#CBD5E1] font-bold"
                            )}
                        >
                            {date.getDate()}
                            {total > 0 && (
                                <span
                                    className={cn(
                                        "mt-0.5 h-1 w-1 rounded-full",
                                        isSelected ? "bg-white" : "bg-[#0D9488]"
                                    )}
                                />
                            )}
                        </button>
                    );
                })}
            </div>
            <p className="mt-3 text-[0.72rem] text-slate-500">Toque em um dia para filtrar os agendamentos.</p>
        </div>
    );
}