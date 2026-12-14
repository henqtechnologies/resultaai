import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

export function MetricCard({ label, value, hint, variacao, tone = "neutral", children }) {
    const positive = Number(variacao) >= 0;
    return (
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 md:p-5">
            <p className="micro-label">{label}</p>
            <p className="mt-2 font-display text-[2rem] font-bold leading-none tracking-tight text-[#0F172A] tabular md:text-[2.4rem]">
                {value}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
                {typeof variacao === "number" && (
                    <span
                        className={cn(
                            "inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 text-[0.7rem] font-semibold tabular",
                            positive
                                ? "border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]"
                                : "border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C]"
                        )}
                    >
                        {positive ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                        {Math.abs(variacao).toFixed(0)}%
                    </span>
                )}
                {hint && (
                    <span className={cn("text-[0.74rem] leading-snug", tone === "muted" ? "text-slate-500" : "text-slate-500")}>
                        {hint}
                    </span>
                )}
            </div>
            {children}
        </div>
    );
}