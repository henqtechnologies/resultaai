import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { BookOpen, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import { DocumentDialog } from "@/components/conhecimento/DocumentDialog";
import { useOrg } from "@/components/layout/OrgContext";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useOrgList } from "@/lib/queries";

export const Route = createFileRoute("/_authed/conhecimento")({
    head: () => ({ meta: [{ title: "Base de conhecimento | ResultaAI" }] }),
    component: ConhecimentoPage,
});

const CATEGORIA_LABEL = {
    faq: "Perguntas frequentes",
    servicos: "Serviços",
    precos: "Preços",
    politicas: "Políticas",
    outro: "Outro",
};

function ConhecimentoPage() {
    const { org } = useOrg();
    const queryClient = useQueryClient();
    const [dialog, setDialog] = useState(null);
    const [excluir, setExcluir] = useState(null);
    const [pending, setPending] = useState(false);

    const { data: documentos = [], isLoading } = useOrgList(
        "KnowledgeDocument",
        org?.id,
        {},
        { sort: "-created_date", limit: 100 }
    );

    const recarregar = () => queryClient.invalidateQueries({ queryKey: ["KnowledgeDocument"] });

    const salvar = async (dados) => {
        setPending(true);
        try {
            if (dialog?.id) {
                await base44.entities.KnowledgeDocument.update(dialog.id, dados);
            } else {
                await base44.entities.KnowledgeDocument.create({ ...dados, organization_id: org.id });
            }
            await recarregar();
            toast.success("Documento salvo");
            setDialog(null);
        } catch (error) {
            toast.error(error.message || "Não foi possível salvar");
        } finally {
            setPending(false);
        }
    };

    const remover = async () => {
        setPending(true);
        try {
            await base44.entities.KnowledgeDocument.delete(excluir.id);
            await recarregar();
            toast.success("Documento removido");
            setExcluir(null);
        } catch (error) {
            toast.error(error.message || "Não foi possível remover");
        } finally {
            setPending(false);
        }
    };

    return (
        <div className="mx-auto w-full max-w-[1000px] px-4 py-5 md:px-8 md:py-8">
            <header className="flex flex-wrap items-end justify-between gap-3">
                <div>
                    <h1 className="font-display text-[1.5rem] font-bold text-[#0F172A]">Base de conhecimento</h1>
                    <p className="mt-1 max-w-xl text-[0.85rem] text-slate-500">
                        O agente só responde com o que estiver aqui. Fora da base, ele encaminha para um atendente.
                    </p>
                </div>
                <button
                    type="button"
                    onClick={() => setDialog({})}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0D9488] px-3 py-2 text-[0.82rem] font-semibold text-white hover:bg-[#0F766E]"
                >
                    <Plus className="h-4 w-4" />
                    Novo documento
                </button>
            </header>

            <div className="mt-4 space-y-2">
                {isLoading && <p className="text-sm text-slate-500">Carregando documentos...</p>}
                {!isLoading && !documentos.length && (
                    <div className="rounded-xl border border-dashed border-[#E2E8F0] bg-white px-5 py-10 text-center">
                        <BookOpen className="mx-auto h-6 w-6 text-slate-400" />
                        <p className="mt-2 text-[0.85rem] text-slate-500">
                            Nenhum documento ainda. Sem base, o agente encaminha todos os contatos para um atendente.
                        </p>
                    </div>
                )}
                {documentos.map((doc) => (
                    <article key={doc.id} className="rounded-xl border border-[#E2E8F0] bg-white p-4">
                        <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h2 className="text-[0.92rem] font-semibold text-[#0F172A]">{doc.titulo}</h2>
                                    <span className="rounded-full border border-[#E2E8F0] px-2 py-0.5 text-[0.68rem] text-slate-500">
                                        {CATEGORIA_LABEL[doc.categoria] || "Outro"}
                                    </span>
                                </div>
                                <p className="mt-1.5 line-clamp-3 text-[0.82rem] leading-relaxed text-slate-600">{doc.conteudo}</p>
                            </div>
                            <div className="flex shrink-0 gap-1">
                                <button
                                    type="button"
                                    onClick={() => setDialog(doc)}
                                    className="rounded-md border border-[#E2E8F0] p-1.5 text-slate-500 hover:text-[#0F172A]"
                                    title="Editar"
                                >
                                    <Pencil className="h-3.5 w-3.5" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setExcluir(doc)}
                                    className="rounded-md border border-[#E2E8F0] p-1.5 text-slate-500 hover:border-[#FECACA] hover:text-[#B91C1C]"
                                    title="Excluir"
                                >
                                    <Trash2 className="h-3.5 w-3.5" />
                                </button>
                            </div>
                        </div>
                    </article>
                ))}
            </div>

            {dialog && (
                <DocumentDialog
                    key={dialog.id || "novo"}
                    open={!!dialog}
                    onOpenChange={(open) => !open && setDialog(null)}
                    documento={dialog.id ? dialog : null}
                    onSave={salvar}
                    pending={pending}
                />
            )}

            <AlertDialog open={!!excluir} onOpenChange={(open) => !open && setExcluir(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Excluir documento</AlertDialogTitle>
                        <AlertDialogDescription>
                            O agente deixa de usar "{excluir?.titulo}" imediatamente. Esta ação não pode ser desfeita.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancelar</AlertDialogCancel>
                        <AlertDialogAction onClick={remover} disabled={pending}>
                            Excluir
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}