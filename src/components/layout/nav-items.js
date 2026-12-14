import {
    AlertTriangle,
    BookOpen,
    Building2,
    CalendarDays,
    FlaskConical,
    Gauge,
    LayoutDashboard,
    MessageCircle,
    MessagesSquare,
    Receipt,
    ScrollText,
    Settings2,
    ShieldAlert,
    Users,
} from "lucide-react";

export const CLIENT_NAV = [
    { to: "/", label: "Dashboard", icon: LayoutDashboard },
    { to: "/conversas", label: "Conversas", icon: MessagesSquare },
    { to: "/agenda", label: "Agenda", icon: CalendarDays },
    { to: "/conhecimento", label: "Conhecimento", icon: BookOpen },
    { to: "/servico", label: "Configurações", icon: Settings2 },
    { to: "/whatsapp", label: "WhatsApp", icon: MessageCircle },
    { to: "/resultados", label: "Contestação", icon: ShieldAlert },
    { to: "/faturas", label: "Faturas", icon: Receipt },
    { to: "/simulador", label: "Simulador WhatsApp", icon: FlaskConical },
];

export const ADMIN_NAV = [
    { to: "/admin", label: "Visão geral", icon: Gauge },
    { to: "/admin/clientes", label: "Clientes", icon: Building2 },
    { to: "/admin/problemas", label: "Fila de problemas", icon: AlertTriangle },
    { to: "/admin/usuarios", label: "Usuários", icon: Users },
    { to: "/admin/auditoria", label: "Auditoria", icon: ScrollText },
];

export const MOBILE_NAV = [
    { to: "/", label: "Início", icon: LayoutDashboard, exact: true },
    { to: "/conversas", label: "Conversas", icon: MessagesSquare },
    { to: "/agenda", label: "Agenda", icon: CalendarDays },
    { to: "/simulador", label: "Simulador", icon: FlaskConical },
];