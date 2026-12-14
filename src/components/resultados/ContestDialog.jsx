import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { brl, dataBR, dataHoraBR, diasAte, TIPO_RESULTADO } from "@/lib/format";

export function ContestDialog({ resultado, onOpenChange, onConfirm, pending }) {
    const [motivo, setMotivo] = useState("");
    const aberto = !!resultado;

    return (
        <Dialog open={aberto} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Contestar resultado</DialogTitle>
                    <DialogDescription>
                        {resultado ? (
                            <>
                                {TIPO_RESULTADO[resultado.tipo] || resultado.tipo} · {resultado.contato_nome} ·{" "}
                                {dataHoraBR(resultado.data_ocorrencia)} · {brl(resultado.valor_unitario)}
                                <br />
                                Janela de contestação termina em {dataBR(resultado.data_fim_contestacao)} (
                                {diasAte(resultado.data_fim_contestacao)} dias).
                            </>
                        ) : null}
                    </DialogDescription>
                </DialogHeader>
                <div>
                    <label className="mb-1 block text-[0.8rem] font-medium text-slate-700">Motivo da contestação</label>
                    <Textarea
                        rows={4}
                        value={motivo}
                        onChange={(event) => setMotivo(event.target.value)}
                        placeholder="Ex.: o contato não compareceu ao horário agendado."
                    />
                    <p className="mt-1 text-[0.72rem] text-slate-500">
                        O resultado sai da cobrança e entra na fila de análise da plataforma.
                    </p>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        Cancelar
                    </Button>
                    <Button
                        onClick={() => onConfirm(motivo.trim())}
                        disabled={pending || motivo.trim().length < 5}
                        className="bg-[#B91C1C] text-white hover:bg-[#991B1B]"
                    >
                        {pending ? "Enviando..." : "Confirmar contestação"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}