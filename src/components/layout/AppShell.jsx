import { useEffect, useState } from "react";
import { MobileNav, MobileTopBar } from "@/components/layout/MobileNav";
import { OrgProvider } from "@/components/layout/OrgContext";
import { Sidebar } from "@/components/layout/Sidebar";
import { useSession } from "@/lib/useSession";

const STORAGE_KEY = "resultaai:empresa";

function Frame({ session, org, orgs, setOrgId, children }) {
    const value = { user: session.user, papel: session.papel, org, orgs, setOrgId };
    return (
        <OrgProvider value={value}>
            <div className="min-h-screen bg-[#F8FAFC]">
                <Sidebar />
                <MobileTopBar />
                <main className="md:pl-60">
                    <div className="pb-20 md:pb-0">{children}</div>
                </main>
                <MobileNav />
            </div>
        </OrgProvider>
    );
}

export function AppShell({ children }) {
    const { data, isLoading, isError, refetch } = useSession();
    const [selected, setSelected] = useState("");

    useEffect(() => {
        setSelected(window.localStorage.getItem(STORAGE_KEY) || "");
    }, []);

    if (isLoading) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC]">
                <div className="text-center">
                    <p className="font-display text-xl font-extrabold text-[#0F172A]">
                        Resulta<span className="text-[#0D9488]">AI</span>
                    </p>
                    <p className="mt-2 text-sm text-slate-500">Carregando sua operação...</p>
                </div>
            </div>
        );
    }

    if (isError || !data) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-6">
                <div className="max-w-sm text-center">
                    <p className="font-display text-lg font-bold text-[#0F172A]">Não foi possível carregar sua conta</p>
                    <p className="mt-2 text-sm text-slate-500">
                        Verifique se o seu usuário já tem uma empresa vinculada e tente novamente.
                    </p>
                    <button
                        type="button"
                        onClick={() => refetch()}
                        className="mt-4 rounded-lg bg-[#0D9488] px-4 py-2 text-sm font-semibold text-white"
                    >
                        Tentar novamente
                    </button>
                </div>
            </div>
        );
    }

    const orgs = data.orgs || [];
    const org = orgs.find((item) => item.id === selected) || data.org || orgs[0] || null;
    const setOrgId = (id) => {
        setSelected(id);
        try {
            window.localStorage.setItem(STORAGE_KEY, id);
        } catch {
            /* storage indisponível */
        }
    };

    return (
        <Frame session={data} org={org} orgs={orgs} setOrgId={setOrgId}>
            {children}
        </Frame>
    );
}