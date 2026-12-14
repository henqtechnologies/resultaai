import { cn } from "@/lib/utils";
import {
    STATUS_AGENDAMENTO,
    STATUS_CONVERSA,
    STATUS_RESULTADO,
} from "@/lib/format";

const TONES = {
    pendente: "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]",
    pendente_aprovacao: "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]",
    confirmado: "bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]",
    compareceu: "bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]",
    cobrado: "bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]",
    contestado: "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]",
    faltou: "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]",
    cancelado: "bg-[#F8FAFC] text-[#475569] border-[#E2E8F0]",
    agendado: "bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]",
    aberta: "bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4]",
    com_humano: "bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]",
    encerrada: "bg-[#F8FAFC] text-[#475569] border-[#E2E8F0]",
    ativo: "bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]",
    pausado: "bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]",
    trial: "bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]",
};

const LABELS = {
    ...STATUS_RESULTADO,
    ...STATUS_AGENDAMENTO,
    ...STATUS_CONVERSA,
    ativo: "Ativo",
    pausado: "Pausado",
    trial: "Trial",
};

export function StatusBadge({ status, label, className }) {
    return (
        <span
            className={cn(
                "inline-flex items-center rounded-full border px-2 py-0.5 text-[0.72rem] font-medium whitespace-nowrap",
                TONES[status] || "bg-[#F8FAFC] text-[#475569] border-[#E2E8F0]",
                className
            )}
        >
            {label || LABELS[status] || status}
        </span>
    );
}