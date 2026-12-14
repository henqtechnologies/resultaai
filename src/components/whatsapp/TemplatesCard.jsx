import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const IDIOMAS = [
    { value: "pt_BR", label: "Português (BR)" },
    { value: "en_US", label: "Inglês (EUA)" },
    { value: "es_ES", label: "Espanhol" },
];

const CATEGORIAS = ["UTILITY", "MARKETING", "AUTHENTICATION"];

export function TemplatesCard({ templates, onSave, pending }) {
    const [nome, setNome] = useState("");
    const [idioma, setIdioma] = useState("pt_BR");
    const [categoria, setCategoria] = useState("UTILITY");

    const adicionar = () => {
        if (!nome.trim()) return;
        onSave([...(templates || []), { nome: nome.trim(), idioma, categoria }]);
        setNome("");
    };

    const remover = (index) => onSave((templates || []).filter((_, i) => i !== index));

    return (
        <section className="rounded-xl border border-[#E2E8F0] bg-white p-4 md:p-5">
            <h2 className="font-display text-[1.05rem] font-bold text-[#0F172A]">Templates aprovados</h2>
            <p className="mt-0.5 text-[0.8rem] text-slate-500">
                Fora da janela de 24 horas, só é possível iniciar a conversa com um template aprovado no Meta.
            </p>

            <div className="mt-3 space-y-2">
                {!(templates || []).length && (
                    <p className="rounded-lg border border-dashed border-[#E2E8F0] px-3 py-3 text-[0.8rem] text-slate-500">
                        Nenhum template cadastrado. Sem templates, o agente só responde dentro da janela de 24h.
                    </p>
                )}
                {(templates || []).map((template, index) => (
                    <div key={`${template.nome}-${index}`} className="flex items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] px-3 py-2">
                        <div className="min-w-0">
                            <p className="truncate text-[0.84rem] font-medium text-[#0F172A]">{template.nome}</p>
                            <p className="text-[0.72rem] text-slate-500">
                                {template.idioma} · {template.categoria || "UTILITY"}
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={() => remover(index)}
                            disabled={pending}
                            className="rounded-md border border-[#E2E8F0] p-1.5 text-slate-500 hover:border-[#FECACA] hover:text-[#B91C1C]"
                            title="Remover"
                        >
                            <Trash2 className="h-3.5 w-3.5" />
                        </button>
                    </div>
                ))}
            </div>

            <div className="mt-3 grid gap-2 border-t border-[#E2E8F0] pt-3 md:grid-cols-[1fr_auto_auto_auto]">
                <div>
                    <Label htmlFor="template_nome" className="text-[0.75rem]">
                        Nome do template
                    </Label>
                    <Input
                        id="template_nome"
                        value={nome}
                        onChange={(event) => setNome(event.target.value)}
                        placeholder="ex.: retomada_atendimento"
                        className="h-9"
                    />
                </div>
                <div>
                    <Label htmlFor="template_idioma" className="text-[0.75rem]">
                        Idioma
                    </Label>
                    <select
                        id="template_idioma"
                        value={idioma}
                        onChange={(event) => setIdioma(event.target.value)}
                        className="h-9 w-full rounded-md border border-[#E2E8F0] bg-white px-2 text-[0.8rem]"
                    >
                        {IDIOMAS.map((item) => (
                            <option key={item.value} value={item.value}>
                                {item.label}
                            </option>
                        ))}
                    </select>
                </div>
                <div>
                    <Label htmlFor="template_categoria" className="text-[0.75rem]">
                        Categoria
                    </Label>
                    <select
                        id="template_categoria"
                        value={categoria}
                        onChange={(event) => setCategoria(event.target.value)}
                        className="h-9 w-full rounded-md border border-[#E2E8F0] bg-white px-2 text-[0.8rem]"
                    >
                        {CATEGORIAS.map((item) => (
                            <option key={item} value={item}>
                                {item}
                            </option>
                        ))}
                    </select>
                </div>
                <div className="flex items-end">
                    <button
                        type="button"
                        onClick={adicionar}
                        disabled={pending || !nome.trim()}
                        className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#E2E8F0] px-3 text-[0.8rem] font-medium text-[#0F172A] hover:bg-[#F8FAFC] disabled:opacity-50"
                    >
                        <Plus className="h-3.5 w-3.5" />
                        Adicionar
                    </button>
                </div>
            </div>
        </section>
    );
}