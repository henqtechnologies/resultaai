import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { UserPlus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { fetchList } from "@/lib/queries";

export const Route = createFileRoute("/_authed/admin/usuarios")({
    head: () => ({ meta: [{ title: "Usuários | ResultaAI" }] }),
    component: AdminUsuarios,
});

const PAPEIS = [
    { value: "platform_admin", label: "Administrador da plataforma" },
    { value: "gestor", label: "Dono/Gestor da empresa" },
    { value: "operador", label: "Operador da empresa" },
];

function AdminUsuarios() {
    const queryClient = useQueryClient();
    const [email, setEmail] = useState("");
    const [pending, setPending] = useState(false);

    const { data, isLoading } = useQuery({
        queryKey: ["admin", "usuarios"],
        queryFn: async () => {
            const [usuarios, orgs] = await Promise.all([
                base44.entities.User.list(),
                fetchList("Organization", {}, { limit: 100 }),
            ]);
            return { usuarios: Array.isArray(usuarios) ? usuarios : usuarios.items || [], orgs };
        },
    });

    const orgs = data?.orgs || [];
    const usuarios = data?.usuarios || [];

    const atualizar = async (usuario, patch) => {
        try {
            await base44.entities.User.update(usuario.id, patch);
            await queryClient.invalidateQueries({ queryKey: ["admin", "usuarios"] });
            toast.success("Acesso atualizado");
        } catch (error) {
            toast.error(error.message || "Não foi possível atualizar o usuário");
        }
    };

    const convidar = async () => {
        if (!email.trim()) return;
        setPending(true);
        try {
            await base44.users.inviteUser(email.trim(), "user");
            await queryClient.invalidateQueries({ queryKey: ["admin", "usuarios"] });
            toast.success("Convite enviado. Defina a empresa depois do primeiro acesso.");
            setEmail("");
        } catch (error) {
            toast.error(error.message || "Não foi possível convidar");
        } finally {
            setPending(false);
        }
    };

    return (
        <div className="mx-auto w-full max-w-[1000px] px-4 py-5 md:px-8 md:py-8">
            <header>
                <p className="micro-label">Administração da plataforma</p>
                <h1 className="mt-1 font-display text-[1.5rem] font-bold text-[#0F172A]">Usuários e acessos</h1>
                <p className="mt-1 text-[0.85rem] text-slate-500">
                    Cada usuário só vê os dados da empresa vinculada. Administradores da plataforma veem tudo.
                </p>
            </header>

            <section className="mt-4 rounded-xl border border-[#E2E8F0] bg-white p-4">
                <p className="micro-label">Convidar para a plataforma</p>
                <div className="mt-2 flex flex-wrap gap-2">
                    <input
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        placeholder="email@empresa.com.br"
                        className="min-w-0 flex-1 rounded-lg border border-[#E2E8F0] px-3 py-2 text-[0.85rem] outline-none focus:border-[#0D9488]"
                    />
                    <button
                        type="button"
                        onClick={convidar}
                        disabled={pending || !email.trim()}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D9488] px-3 py-2 text-[0.82rem] font-semibold text-white hover:bg-[#0F766E] disabled:opacity-60"
                    >
                        <UserPlus className="h-4 w-4" />
                        {pending ? "Enviando..." : "Convidar"}
                    </button>
                </div>
            </section>

            <section className="mt-4 overflow-hidden rounded-xl border border-[#E2E8F0] bg-white">
                <div className="border-b border-[#E2E8F0] px-4 py-3">
                    <h2 className="font-display text-[1rem] font-bold text-[#0F172A]">Usuários</h2>
                </div>
                {isLoading && <p className="px-4 py-5 text-sm text-slate-500">Carregando usuários...</p>}
                <div className="divide-y divide-[#EEF2F6]">
                    {usuarios.map((usuario) => (
                        <div key={usuario.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                            <div className="min-w-0">
                                <p className="text-[0.85rem] font-medium text-[#0F172A]">{usuario.full_name || usuario.email}</p>
                                <p className="text-[0.74rem] text-slate-500">{usuario.email}</p>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                <select
                                    value={usuario.papel || ""}
                                    onChange={(event) => atualizar(usuario, { papel: event.target.value })}
                                    className="rounded-lg border border-[#E2E8F0] bg-white px-2 py-1.5 text-[0.76rem] text-slate-600"
                                >
                                    <option value="">Definir perfil</option>
                                    {PAPEIS.map((papel) => (
                                        <option key={papel.value} value={papel.value}>
                                            {papel.label}
                                        </option>
                                    ))}
                                </select>
                                <select
                                    value={usuario.organization_id || ""}
                                    onChange={(event) => atualizar(usuario, { organization_id: event.target.value })}
                                    className="rounded-lg border border-[#E2E8F0] bg-white px-2 py-1.5 text-[0.76rem] text-slate-600"
                                >
                                    <option value="">Sem empresa</option>
                                    {orgs.map((org) => (
                                        <option key={org.id} value={org.id}>
                                            {org.nome}
                                        </option>
                                    ))}
                                </select>
                            </div>
                        </div>
                    ))}
                    {!isLoading && !usuarios.length && (
                        <p className="px-4 py-5 text-[0.85rem] text-slate-500">Nenhum usuário ainda.</p>
                    )}
                </div>
            </section>
        </div>
    );
}