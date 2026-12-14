import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

const CATEGORIAS = [
    { value: "faq", label: "Perguntas frequentes" },
    { value: "servicos", label: "Serviços" },
    { value: "precos", label: "Preços" },
    { value: "politicas", label: "Políticas" },
    { value: "outro", label: "Outro" },
];

export function DocumentDialog({ open, onOpenChange, documento, onSave, pending }) {
    const [titulo, setTitulo] = useState(documento?.titulo || "");
    const [categoria, setCategoria] = useState(documento?.categoria || "faq");
    const [conteudo, setConteudo] = useState(documento?.conteudo || "");

    const salvar = () => {
        if (!titulo.trim() || !conteudo.trim()) return;
        onSave({ titulo: titulo.trim(), categoria, conteudo: conteudo.trim() });
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>{documento ? "Editar documento" : "Novo documento"}</DialogTitle>
                </DialogHeader>
                <div className="space-y-3">
                    <div>
                        <Label htmlFor="titulo">Título</Label>
                        <Input id="titulo" value={titulo} onChange={(event) => setTitulo(event.target.value)} placeholder="Ex.: Política de cancelamento" />
                    </div>
                    <div>
                        <Label>Categoria</Label>
                        <Select value={categoria} onValueChange={setCategoria}>
                            <SelectTrigger>
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {CATEGORIAS.map((item) => (
                                    <SelectItem key={item.value} value={item.value}>
                                        {item.label}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div>
                        <Label htmlFor="conteudo">Conteúdo que o agente pode usar</Label>
                        <Textarea
                            id="conteudo"
                            rows={7}
                            value={conteudo}
                            onChange={(event) => setConteudo(event.target.value)}
                            placeholder="Descreva serviços, preços, horários e políticas exatamente como o agente deve responder."
                        />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        Cancelar
                    </Button>
                    <Button onClick={salvar} disabled={pending || !titulo.trim() || !conteudo.trim()}>
                        {pending ? "Salvando..." : "Salvar documento"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}