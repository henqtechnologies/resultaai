import {
    httpError,
    atualizarAgendamento,
    atualizarServico,
    aprovarAgendamento,
    assumirConversa,
    calcularCustoPorResultado,
    contestarResultado,
    criarAgendamento,
    criarContato,
    devolverAoAgente,
    gerarFaturaMensal,
    pausarServico,
    registrarResultado,
} from "@/lib/ops.server";
import { receberMensagem, responderConversa } from "@/lib/agent.server";
import { listarHorariosLivres } from "@/lib/agenda.server";

export const HANDLERS = {
    receber_mensagem: receberMensagem,
    responder_conversa: responderConversa,
    listar_horarios_livres: listarHorariosLivres,
    criar_agendamento: criarAgendamento,
    registrar_resultado: registrarResultado,
    contestar_resultado: contestarResultado,
    pausar_servico: pausarServico,
    gerar_fatura_mensal: gerarFaturaMensal,
    calcular_custo_por_resultado: calcularCustoPorResultado,
    atualizar_servico: atualizarServico,
    aprovar_agendamento: aprovarAgendamento,
    atualizar_agendamento: atualizarAgendamento,
    assumir_conversa: assumirConversa,
    devolver_ao_agente: devolverAoAgente,
    criar_contato: criarContato,
};

/**
 * Executa uma operação headless. O cliente de serviço é usado internamente,
 * mas o acesso à empresa é sempre validado contra o usuário autenticado.
 */
export async function executeOperation(context, body) {
    const handler = HANDLERS[body?.acao];
    if (!handler) throw httpError(`Ação desconhecida: ${body?.acao}`, 400);
    const client = context.getBase44().asServiceRole;
    const { acao, payload, ...rest } = body;
    const merged = { ...rest, ...(payload || {}) };
    return handler(client, context.user, {
        ...merged,
        organization_id: merged.organization_id,
        idempotency_key: merged.idempotency_key,
    });
}