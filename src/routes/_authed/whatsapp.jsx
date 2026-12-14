import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, Copy, MessageCircle, RefreshCw, ShieldCheck, Unplug } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ConnectForm } from "@/components/whatsapp/ConnectForm";
import { TemplatesCard } from "@/components/whatsapp/TemplatesCard";
import { useOrg } from "@/components/layout/OrgContext";
import { StatusBadge } from "@/components/common/StatusBadge";
import { dataHoraBR } from "@/lib/format";
import {
    checkWhatsAppCredentials,
    disconnectWhatsApp,
    getWhatsAppChannel,
    regenerateWhatsAppVerifyToken,
    saveWhatsAppChannel,
    saveWhatsAppTemplates,
} from "@/lib/whatsapp-fns";

export const Route = createFileRoute("/_authed/whatsapp")({
    head: () => ({ meta: [{ title: "WhatsApp | ResultaAI" }] }),
    component: WhatsAppPage,
});

function WhatsAppPage() {
    const { org } = useOrg();
    const queryClient = useQueryClient();
    const [webhookUrl, setWebhookUrl] = useState("");
    const [saving, setSaving] = useState(false);
    const [erro, setErro] = useState("");
    const [verifyToken, setVerifyToken] = useState("");
    const [reconectar, setReconectar] = useState(false);

    const { data, isLoading } = useQuery({
        queryKey: ["whatsapp", org?.id],
        queryFn: () => getWhatsAppChannel({ data: { organization_id: org.id } }),
        enabled: !!org?.id,
    });

    useEffect(() => {
        setWebhookUrl(`${window.location.origin}/api/whatsapp_webhook`);
    }, []);

    const canal = data?.canal;
    const templates = canal?.templates || [];

    const recarregar = () => queryClient.invalidateQueries({ queryKey: ["whatsapp", org?.id] });

    const copiar = async (texto, rotulo) => {
        try {
            await navigator.clipboard.writeText(texto);
            toast.success(`${rotulo} copiado`);
        } catch {
            toast.error("Não foi possível copiar");
        }
    };

    const conectar = async (form) => {
        setSaving(true);
        setErro("");
        try {
            const resposta = await saveWhatsAppChannel({
                data: {
                    organization_id: org.id,
                    phone_number_id: form.phone_number_id,
                    waba_id: form.waba_id,
                    access_token: form.access_token,
                    app_secret: form.app_secret,
                },
            });
            if (!resposta.ok) {
                setErro(resposta.erro || "Não foi possível conectar");
                return;
            }
            setVerifyToken(resposta.verify_token);
            setReconectar(false);
            await recarregar();
            toast.success(`Número ${resposta.display_phone_number || ""} conectado`);
        } catch (error) {
            setErro(error.message || "Não foi possível conectar");
        } finally {
            setSaving(false);
        }
    };

    const gerarToken = async () => {
        try {
            const resposta = await regenerateWhatsAppVerifyToken({ data: { organization_id: org.id } });
            setVerifyToken(resposta.verify_token);
            toast.success("Novo token de verificação gerado");
        } catch (error) {
            toast.error(error.message || "Não foi possível gerar o token");
        }
    };

    const testar = async () => {
        try {
            const resposta = await checkWhatsAppCredentials({ data: { organization_id: org.id } });
            if (!resposta.ok) {
                toast.error(resposta.erro || "Credenciais inválidas");
                return;
            }
            await recarregar();
            toast.success("Credenciais válidas e número respondendo");
        } catch (error) {
            toast.error(error.message || "Falha ao testar");
        }
    };

    const salvarTemplates = async (lista) => {
        try {
            await saveWhatsAppTemplates({ data: { organization_id: org.id, templates: lista } });
            await recarregar();
            toast.success("Templates atualizados");
        } catch (error) {
            toast.error(error.message || "Não foi possível salvar os templates");
        }
    };

    const desconectar = async () => {
        try {
            await disconnectWhatsApp({ data: { organization_id: org.id } });
            await recarregar();
            setVerifyToken("");
            toast.success("Número desconectado");
        } catch (error) {
            toast.error(error.message || "Não foi possível desconectar");
        }
    };

    return (
        <div className="mx-auto w-full max-w-[900px] space-y-4 px-4 py-5 md:px-8 md:py-8">
            <header className="flex flex-wrap items-start justify-between gap-3">
                <div>
                    <h1 className="font-display text-[1.5rem] font-bold text-[#0F172A]">WhatsApp oficial</h1>
                    <p className="mt-1 max-w-xl text-[0.85rem] text-slate-500">
                        Conecte o número da empresa pela WhatsApp Business Cloud API. O agente atende, qualifica e agenda direto
                        no WhatsApp.
                    </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-white px-2.5 py-1 text-[0.72rem] font-medium text-slate-600">
                    <MessageCircle className="h-3.5 w-3.5 text-[#0D9488]" />
                    Cloud API
                </span>
            </header>

            {isLoading && <p className="text-sm text-slate-500">Carregando canal...</p>}

            {!isLoading && data && !data.chave_ok && (
                <div className="flex items-start gap-2 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-4">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
                    <div>
                        <p className="text-[0.85rem] font-semibold text-[#78350F]">Chave de criptografia não configurada</p>
                        <p className="mt-0.5 text-[0.8rem] leading-relaxed text-[#78350F]">
                            Adicione o segredo <span className="font-mono text-[0.75rem]">WHATSAPP_ENCRYPTION_KEY</span> nas
                            configurações de Secrets do app. Sem ela, as credenciais não podem ser gravadas com segurança.
                        </p>
                    </div>
                </div>
            )}

            {!isLoading && data && data.chave_ok && (!canal || reconectar) && (
                <section className="rounded-xl border border-[#E2E8F0] bg-white p-4 md:p-5">
                    <h2 className="font-display text-[1.05rem] font-bold text-[#0F172A]">
                        {canal ? "Atualizar credenciais" : "Conectar número"}
                    </h2>
                    <p className="mt-0.5 text-[0.8rem] text-slate-500">
                        Informe os dados do número no Meta for Developers. Nada é exibido de volta depois de salvo.
                    </p>
                    <div className="mt-3">
                        <ConnectForm onSave={conectar} pending={saving} erro={erro} />
                    </div>
                    {canal && (
                        <button
                            type="button"
                            onClick={() => setReconectar(false)}
                            className="mt-3 text-[0.78rem] font-medium text-slate-500 hover:text-[#0F172A]"
                        >
                            Cancelar
                        </button>
                    )}
                </section>
            )}

            {verifyToken && (
                <section className="rounded-xl border border-[#99F6E4] bg-[#F0FDFA] p-4">
                    <p className="text-[0.72rem] font-semibold uppercase tracking-[0.08em] text-[#0F766E]">
                        Token de verificação do webhook
                    </p>
                    <p className="mt-1 text-[0.8rem] text-[#134E4A]">
                        Copie agora: este token não será exibido novamente. Cole no campo "Verificar token" do webhook no Meta.
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                        <code className="flex-1 overflow-x-auto rounded-lg border border-[#99F6E4] bg-white px-3 py-2 font-mono text-[0.78rem] text-[#0F172A]">
                            {verifyToken}
                        </code>
                        <button
                            type="button"
                            onClick={() => copiar(verifyToken, "Token")}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D9488] px-3 py-2 text-[0.78rem] font-semibold text-white hover:bg-[#0F766E]"
                        >
                            <Copy className="h-3.5 w-3.5" />
                            Copiar
                        </button>
                    </div>
                </section>
            )}

            {canal && !reconectar && (
                <>
                    <section className="rounded-xl border border-[#E2E8F0] bg-white p-4 md:p-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                                <p className="micro-label">Número conectado</p>
                                <p className="mt-1 font-display text-[1.25rem] font-bold text-[#0F172A]">
                                    {canal.display_phone_number || canal.phone_number_id}
                                </p>
                                <p className="mt-0.5 text-[0.78rem] text-slate-500">
                                    {canal.verified_name || "Conta verificada"} · ID {canal.phone_number_id}
                                    {canal.conectado_em ? ` · desde ${dataHoraBR(canal.conectado_em)}` : ""}
                                </p>
                            </div>
                            <div className="flex flex-col items-end gap-2">
                                <StatusBadge
                                    status={canal.status === "conectado" ? "ativo" : canal.status === "erro" ? "pausado" : "trial"}
                                    label={canal.status === "conectado" ? "Conectado" : canal.status === "erro" ? "Com erro" : "Desconectado"}
                                />
                                <div className="flex gap-1.5">
                                    <button
                                        type="button"
                                        onClick={testar}
                                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-[0.76rem] font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
                                    >
                                        <RefreshCw className="h-3.5 w-3.5" />
                                        Testar
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setReconectar(true)}
                                        className="rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-[0.76rem] font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
                                    >
                                        Credenciais
                                    </button>
                                </div>
                            </div>
                        </div>

                        {canal.ultimo_erro && (
                            <p className="mt-3 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[0.78rem] text-[#B91C1C]">
                                Último erro: {canal.ultimo_erro}
                            </p>
                        )}

                        <div className="mt-3 flex flex-wrap gap-3 border-t border-[#E2E8F0] pt-3 text-[0.75rem] text-slate-500">
                            <span className="inline-flex items-center gap-1.5">
                                <ShieldCheck className="h-3.5 w-3.5 text-[#0D9488]" />
                                Token de acesso {canal.tem_token ? "salvo e criptografado" : "ausente"}
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <ShieldCheck className="h-3.5 w-3.5 text-[#0D9488]" />
                                Chave do app {canal.tem_app_secret ? "salva e criptografada" : "ausente"}
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <CheckCircle2 className="h-3.5 w-3.5 text-[#0D9488]" />
                                {canal.tem_verify_token ? "Webhook com token ativo" : "Webhook sem token"}
                            </span>
                        </div>
                    </section>

                    <section className="rounded-xl border border-[#E2E8F0] bg-white p-4 md:p-5">
                        <h2 className="font-display text-[1.05rem] font-bold text-[#0F172A]">Webhook</h2>
                        <p className="mt-0.5 text-[0.8rem] text-slate-500">
                            Cadastre esta URL no Meta em WhatsApp &gt; Configuração. A empresa é identificada pelo número de destino.
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                            <code className="min-w-0 flex-1 overflow-x-auto rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 font-mono text-[0.76rem] text-[#0F172A]">
                                {webhookUrl}
                            </code>
                            <button
                                type="button"
                                onClick={() => copiar(webhookUrl, "URL")}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] px-2.5 py-2 text-[0.78rem] font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
                            >
                                <Copy className="h-3.5 w-3.5" />
                                Copiar
                            </button>
                            <button
                                type="button"
                                onClick={gerarToken}
                                className="rounded-lg border border-[#E2E8F0] px-2.5 py-2 text-[0.78rem] font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
                            >
                                Gerar novo token
                            </button>
                        </div>
                        <p className="mt-2 text-[0.74rem] leading-relaxed text-slate-500">
                            Assine o campo <span className="font-mono">messages</span>. Cada evento é validado pela assinatura
                            HMAC da chave secreta do app antes de ser processado.
                        </p>
                    </section>

                    <TemplatesCard templates={templates} onSave={salvarTemplates} pending={saving} />

                    <section className="rounded-xl border border-[#E2E8F0] bg-white p-4">
                        <h2 className="font-display text-[1.05rem] font-bold text-[#0F172A]">Janela de 24 horas</h2>
                        <p className="mt-1 text-[0.8rem] leading-relaxed text-slate-500">
                            O agente responde livremente até 24 horas depois da última mensagem do contato. Passado esse prazo, só um
                            template aprovado reabre a conversa — na tela de Conversas aparece o aviso e o envio do template.
                        </p>
                    </section>

                    <div className="flex justify-end">
                        <button
                            type="button"
                            onClick={desconectar}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#FECACA] px-3 py-2 text-[0.8rem] font-medium text-[#B91C1C] hover:bg-[#FEF2F2]"
                        >
                            <Unplug className="h-3.5 w-3.5" />
                            Desconectar número
                        </button>
                    </div>
                </>
            )}
        </div>
    );
}