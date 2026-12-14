import { Link } from "@tanstack/react-router";
import { Menu } from "lucide-react";
import { useState } from "react";
import { useOrg } from "@/components/layout/OrgContext";
import { ADMIN_NAV, CLIENT_NAV, MOBILE_NAV } from "@/components/layout/nav-items";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

export function MobileTopBar() {
    const { org, orgs, setOrgId, papel } = useOrg();
    const [open, setOpen] = useState(false);
    const isAdmin = papel === "platform_admin";

    return (
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-[#E2E8F0] bg-[#0F172A] px-4 py-3 md:hidden">
            <div className="min-w-0">
                <p className="font-display text-base font-extrabold leading-none text-white">
                    Resulta<span className="text-[#2DD4BF]">AI</span>
                </p>
                <select
                    value={org?.id || ""}
                    onChange={(event) => setOrgId(event.target.value)}
                    className="mt-1 max-w-[190px] truncate bg-transparent text-[0.72rem] text-slate-400 outline-none"
                >
                    {orgs.map((item) => (
                        <option key={item.id} value={item.id} className="text-slate-900">
                            {item.nome}
                        </option>
                    ))}
                </select>
            </div>
            <Sheet open={open} onOpenChange={setOpen}>
                <SheetTrigger className="rounded-lg border border-white/15 p-2 text-white">
                    <Menu className="h-5 w-5" />
                </SheetTrigger>
                <SheetContent side="right" className="w-[280px] overflow-y-auto">
                    <SheetHeader>
                        <SheetTitle className="text-left">Menu</SheetTitle>
                    </SheetHeader>
                    <div className="mt-4 space-y-1">
                        {CLIENT_NAV.map((item) => {
                            const Icon = item.icon;
                            return (
                                <Link
                                    key={item.to}
                                    to={item.to}
                                    onClick={() => setOpen(false)}
                                    activeOptions={{ exact: item.to === "/" }}
                                    className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600"
                                    activeProps={{ className: "flex items-center gap-2.5 rounded-lg bg-[#F0FDFA] px-3 py-2.5 text-sm font-semibold text-[#0F766E]" }}
                                >
                                    <Icon className="h-4 w-4" />
                                    {item.label}
                                </Link>
                            );
                        })}
                        {isAdmin &&
                            ADMIN_NAV.map((item) => {
                                const Icon = item.icon;
                                return (
                                    <Link
                                        key={item.to}
                                        to={item.to}
                                        onClick={() => setOpen(false)}
                                        className="flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600"
                                        activeProps={{ className: "flex items-center gap-2.5 rounded-lg bg-[#F0FDFA] px-3 py-2.5 text-sm font-semibold text-[#0F766E]" }}
                                    >
                                        <Icon className="h-4 w-4" />
                                        {item.label}
                                    </Link>
                                );
                            })}
                    </div>
                </SheetContent>
            </Sheet>
        </header>
    );
}

export function MobileNav() {
    return (
        <nav className="fixed bottom-0 left-0 right-0 z-30 grid grid-cols-5 border-t border-[#E2E8F0] bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
            {MOBILE_NAV.map((item) => {
                const Icon = item.icon;
                return (
                    <Link
                        key={item.to}
                        to={item.to}
                        activeOptions={{ exact: !!item.exact }}
                        className="flex flex-col items-center gap-1 px-1 py-2.5 text-[0.65rem] font-medium text-slate-500"
                        activeProps={{ className: "flex flex-col items-center gap-1 px-1 py-2.5 text-[0.65rem] font-semibold text-[#0D9488]" }}
                    >
                        <Icon className="h-5 w-5" />
                        {item.label}
                    </Link>
                );
            })}
            <MenuButton />
        </nav>
    );
}

function MenuButton() {
    const [open, setOpen] = useState(false);
    const { org, orgs, setOrgId, papel } = useOrg();
    const isAdmin = papel === "platform_admin";

    return (
        <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger className="flex flex-col items-center gap-1 px-1 py-2.5 text-[0.65rem] font-medium text-slate-500">
                <Menu className="h-5 w-5" />
                Mais
            </SheetTrigger>
            <SheetContent side="bottom" className="max-h-[85vh] overflow-y-auto">
                <SheetHeader>
                    <SheetTitle className="text-left">Todas as áreas</SheetTitle>
                </SheetHeader>
                <div className="mt-3">
                    <label className="micro-label mb-1.5 block">Empresa</label>
                    <select
                        value={org?.id || ""}
                        onChange={(event) => setOrgId(event.target.value)}
                        className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3 py-2 text-sm"
                    >
                        {orgs.map((item) => (
                            <option key={item.id} value={item.id}>
                                {item.nome}
                            </option>
                        ))}
                    </select>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-2">
                    {[...CLIENT_NAV, ...(isAdmin ? ADMIN_NAV : [])].map((item) => {
                        const Icon = item.icon;
                        return (
                            <Link
                                key={item.to}
                                to={item.to}
                                onClick={() => setOpen(false)}
                                className="flex items-center gap-2 rounded-lg border border-[#E2E8F0] px-3 py-2.5 text-[0.8rem] font-medium text-slate-700"
                            >
                                <Icon className="h-4 w-4 text-[#0D9488]" />
                                {item.label}
                            </Link>
                        );
                    })}
                </div>
            </SheetContent>
        </Sheet>
    );
}