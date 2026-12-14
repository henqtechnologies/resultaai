import { Link } from "@tanstack/react-router";
import { LogOut } from "lucide-react";
import { useOrg } from "@/components/layout/OrgContext";
import { ADMIN_NAV, CLIENT_NAV } from "@/components/layout/nav-items";
import { useAuth } from "@/lib/AuthContext";

function NavItem({ item }) {
    const Icon = item.icon;
    return (
        <Link
            to={item.to}
            activeOptions={{ exact: item.to === "/" }}
            className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[0.84rem] font-medium text-slate-400 transition hover:bg-white/5 hover:text-white"
            activeProps={{
                className:
                    "flex items-center gap-2.5 rounded-lg bg-white/10 px-3 py-2 text-[0.84rem] font-medium text-white",
            }}
        >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="truncate">{item.label}</span>
        </Link>
    );
}

export function Sidebar() {
    const { org, papel, orgs, setOrgId } = useOrg();
    const { user, logout } = useAuth();
    const isAdmin = papel === "platform_admin";

    return (
        <aside className="hidden md:fixed md:inset-y-0 md:left-0 md:z-30 md:flex md:w-60 md:flex-col bg-[#0F172A]">
            <div className="px-5 pb-4 pt-5">
                <p className="font-display text-lg font-extrabold tracking-tight text-white">
                    Resulta<span className="text-[#2DD4BF]">AI</span>
                </p>
                <p className="mt-0.5 text-[0.68rem] uppercase tracking-[0.12em] text-slate-500">
                    Resultados, não software
                </p>
            </div>

            <div className="px-3 pb-4">
                <label className="micro-label mb-1.5 block text-slate-500">Empresa</label>
                <select
                    value={org?.id || ""}
                    onChange={(event) => setOrgId(event.target.value)}
                    className="w-full rounded-lg border border-white/10 bg-white/5 px-2.5 py-2 text-[0.82rem] font-medium text-white outline-none focus:border-[#2DD4BF]"
                >
                    {orgs.map((item) => (
                        <option key={item.id} value={item.id} className="text-slate-900">
                            {item.nome}
                        </option>
                    ))}
                </select>
            </div>

            <nav className="flex-1 space-y-1 overflow-y-auto px-3">
                {CLIENT_NAV.map((item) => (
                    <NavItem key={item.to} item={item} />
                ))}

                {isAdmin && (
                    <>
                        <p className="px-3 pb-1 pt-4 text-[0.66rem] uppercase tracking-[0.12em] text-slate-500">
                            Plataforma
                        </p>
                        {ADMIN_NAV.map((item) => (
                            <NavItem key={item.to} item={item} />
                        ))}
                    </>
                )}
            </nav>

            <div className="border-t border-white/10 px-4 py-4">
                <div className="flex items-center gap-2 text-[0.75rem] text-slate-400">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#34D399]" />
                    Agente operando
                </div>
                <div className="mt-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                        <p className="truncate text-[0.8rem] font-medium text-white">{user?.full_name || "Conta"}</p>
                        <p className="truncate text-[0.7rem] text-slate-500">
                            {isAdmin ? "Administrador da plataforma" : org?.nome}
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => logout()}
                        title="Sair"
                        className="rounded-md p-1.5 text-slate-500 transition hover:bg-white/10 hover:text-white"
                    >
                        <LogOut className="h-4 w-4" />
                    </button>
                </div>
            </div>
        </aside>
    );
}