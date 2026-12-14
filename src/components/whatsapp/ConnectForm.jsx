import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ConnectForm({ onSave, pending, erro }) {
    const [form, setForm] = useState({
        phone_number_id: "",
        waba_id: "",
        access_token: "",
        app_secret: "",
    });

    const set = (campo) => (event) => setForm((prev) => ({ ...prev, [campo]: event.target.value }));

    return (
        <div className="space-y-3">
            <div className="grid gap-3 md:grid-cols-2">
                <div>
                    <Label htmlFor="phone_number_id">ID do número de telefone</Label>
                    <Input
                        id="phone_number_id"
                        value={form.phone_number_id}
                        onChange={set("phone_number_id")}
                        placeholder="Ex.: 123456789012345"
                        autoComplete="off"
                    />
                </div>
                <div>
                    <Label htmlFor="waba_id">ID da conta do WhatsApp Business</Label>
                    <Input
                        id="waba_id"
                        value={form.waba_id}
                        onChange={set("waba_id")}
                        placeholder="Opcional"
                        autoComplete="off"
                    />
                </div>
                <div>
                    <Label htmlFor="access_token">Token de acesso permanente</Label>
                    <Input
                        id="access_token"
                        type="password"
                        value={form.access_token}
                        onChange={set("access_token")}
                        placeholder="EAAG..."
                        autoComplete="new-password"
                    />
                </div>
                <div>
                    <Label htmlFor="app_secret">Chave secreta do app (Meta)</Label>
                    <Input
                        id="app_secret"
                        type="password"
                        value={form.app_secret}
                        onChange={set("app_secret")}
                        placeholder="Usada para validar o webhook"
                        autoComplete="new-password"
                    />
                </div>
            </div>

            <p className="text-[0.74rem] leading-relaxed text-slate-500">
                Os dois campos de credencial são criptografados antes de serem gravados e nunca voltam a aparecer na tela.
                Você pode encontrá-los no painel do app em Meta for Developers, em WhatsApp &gt; Configuração da API.
            </p>

            {erro && (
                <p className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[0.8rem] text-[#B91C1C]">{erro}</p>
            )}

            <button
                type="button"
                onClick={() => onSave(form)}
                disabled={pending || !form.phone_number_id.trim() || !form.access_token.trim() || !form.app_secret.trim()}
                className="rounded-lg bg-[#0D9488] px-4 py-2.5 text-[0.85rem] font-semibold text-white hover:bg-[#0F766E] disabled:opacity-60"
            >
                {pending ? "Validando credenciais..." : "Conectar número"}
            </button>
        </div>
    );
}