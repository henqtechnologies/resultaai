import { pageItems } from "@/lib/page-items";
import { configAgenda, ocupacoes } from "@/lib/agenda.server";
import { criarEventoGoogle } from "@/lib/google-calendar.server";
import { enviarTexto } from "@/lib/whatsapp-graph.server";

export { pageItems };

const DAY = 86400000;

export function httpError(message, status) {
    return Object.assign(new Error(message), { status });
}

export function assertOrgAccess(user, organizationId) {
    if (!organizationId) throw httpError("organization_id é obrigatório", 400);
    if (user?.role === "admin") return;
    if (!user?.organization_id || user.organization_id !== organizationId) {
        throw httpError("Acesso negado a esta empresa", 403);
    }
}



async function readIdempotent(client, organizationId, acao, key) {
    if (!key) return null;
    const rows = await pageItems(
        await client.entities.ActionLog.filter(
            { organization_id: organizationId, acao, idempotency_key: key },
            { limit: 1 }
        )
    );
    if (!rows.length) return null;
    try {
        return JSON.parse(rows[0].saida || "null");
    } catch {
        return null;
    }
}

async function writeLog(client, { organizationId, agente, acao, entrada, saida, idempotencyKey }) {
    return client.entities.ActionLog.create({
        organization_id: organizationId,
        agente: agente || "sistema",
        acao,
        entrada: JSON.stringify(entrada ?? {}),
        saida: JSON.stringify(saida ?? {}),
        idempotency_key: idempotencyKey || "",
        data: new Date().toISOString(),
    });
}

async function resolvePrice(client, organizationId, tipo, valor) {
    const explicit = Number(valor);
    if (Number.isFinite(explicit) && explicit > 0) return explicit;
    const org = await client.entities.Organization.get(organizationId);
    const fromOrg = Number(org?.precos?.[tipo]);
    return Number.isFinite(fromOrg) ? fromOrg : 0;
}

export async function registrarResultadoInterno(client, params) {
    const {
        organizationId,
        tipo,
        contatoNome,
        conversationId,
        appointmentId,
        evidencia,
        valor,
        confirmar,
        dataOcorrencia,
        agente,
    } = params;

    if (!tipo) throw httpError("tipo é obrigatório", 400);
    if (!conversationId && !appointmentId && !evidencia) {
        throw httpError("Um resultado precisa de evidência registrada", 400);
    }

    const valorUnitario = await resolvePrice(client, organizationId, tipo, valor);
    const ocorrencia = dataOcorrencia ? new Date(dataOcorrencia) : new Date();
    const fim = new Date(ocorrencia.getTime() + 7 * DAY);

    return client.entities.ResultEvent.create({
        organization_id: organizationId,
        tipo,
        contato_nome: contatoNome || "",
        conversation_id: conversationId || "",
        appointment_id: appointmentId || "",
        evidencia_descricao: evidencia || `Conversa ${conversationId}`,
        valor_unitario: valorUnitario,
        status: confirmar ? "confirmado" : "pendente",
        data_ocorrencia: ocorrencia.toISOString(),
        data_fim_contestacao: fim.toISOString(),
        contestacao_motivo: "",
        contestado_em: "",
        invoice_id: "",
        agente: agente || "agente_atendimento",
        idempotency_key: params.idempotencyKey || "",
    });
}

export async function registrarResultado(client, user, p) {
    assertOrgAccess(user, p.organization_id);
    const cached = await readIdempotent(client, p.organization_id, "registrar_resultado", p.idempotency_key);
    if (cached) return { ...cached, idempotente: true };

    const result = await registrarResultadoInterno(client, {
        organizationId: p.organization_id,
        tipo: p.tipo,
        contatoNome: p.contato_nome,
        conversationId: p.conversation_id,
        appointmentId: p.appointment_id,
        evidencia: p.evidencia_descricao,
        valor: p.valor_unitario,
        confirmar: !!p.confirmar,
        dataOcorrencia: p.data_ocorrencia,
        agente: p.agente,
        idempotencyKey: p.idempotency_key,
    });

    const saida = {
        result_id: result.id,
        tipo: result.tipo,
        status: result.status,
        valor_unitario: result.valor_unitario,
        data_fim_contestacao: result.data_fim_contestacao,
    };
    await writeLog(client, {
        organizationId: p.organization_id,
        agente: p.agente || "agente_atendimento",
        acao: "registrar_resultado",
        entrada: { tipo: p.tipo, conversa: p.conversation_id, agendamento: p.appointment_id },
        saida,
        idempotencyKey: p.idempotency_key,
    });
    return saida;
}

async function enviarConfirmacao(client, { organizationId, contactId, telefone, contactNome, servico, inicio }) {
    let numero = telefone;
    if (!numero && contactId) {
        const contato = await client.entities.Contact.get(contactId).catch(() => null);
        numero = contato?.telefone || "";
    }
    if (!numero) return null;

    const canais = await pageItems(
        await client.entities.WhatsAppChannel.filter({ organization_id: organizationId }, { limit: 1 })
    );
    const canal = canais[0];
    if (!canal) return null;

    const quando = new Intl.DateTimeFormat("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "America/Sao_Paulo",
    }).format(inicio);
    const primeiro = (contactNome || "").split(" ")[0];
    const texto = `Olá${primeiro ? `, ${primeiro}` : ""}! Seu horário está confirmado: ${servico || "atendimento"} em ${quando}. Se precisar remarcar, é só responder por aqui.`;
    return enviarTexto(canal, numero, texto);
}

export async function criarAgendamento(client, user, p) {
    assertOrgAccess(user, p.organization_id);
    const cached = await readIdempotent(client, p.organization_id, "criar_agendamento", p.idempotency_key);
    if (cached) return { ...cached, idempotente: true };

    if (!p.data_hora) throw httpError("data_hora é obrigatória", 400);
    const inicio = new Date(p.data_hora);
    if (Number.isNaN(inicio.getTime())) throw httpError("data_hora inválida", 400);

    const servicos = await pageItems(
        await client.entities.ServiceInstance.filter(
            { organization_id: p.organization_id, tipo_servico: "atendimento_agendamento" },
            { limit: 1 }
        )
    );
    const org = await client.entities.Organization.get(p.organization_id);
    const config = configAgenda(org, servicos[0]);
    const fim = new Date(inicio.getTime() + config.duracao * 60000);

    const { blocos, google } = await ocupacoes(
        client,
        p.organization_id,
        config,
        new Date(inicio.getTime() - 12 * 3600000),
        new Date(fim.getTime() + 12 * 3600000)
    );
    const conflito = blocos.some((bloco) => inicio.getTime() < bloco.final && fim.getTime() > bloco.comeco);
    if (conflito) {
        throw httpError("Horário indisponível: já existe um compromisso nesse intervalo", 409);
    }

    const appointment = await client.entities.Appointment.create({
        organization_id: p.organization_id,
        contact_id: p.contact_id || "",
        contact_nome: p.contact_nome || "",
        conversation_id: p.conversation_id || "",
        data_hora: inicio.toISOString(),
        servico: p.servico || "Atendimento",
        status: p.status || "agendado",
        observacoes: p.observacoes || "",
        valor: Number(p.valor) || 0,
        idempotency_key: p.idempotency_key || "",
    });

    let eventoGoogle = null;
    if (google.conectado) {
        eventoGoogle = await criarEventoGoogle(client, {
            titulo: `${p.servico || "Atendimento"} · ${p.contact_nome || "Contato"}`,
            descricao: `Agendamento criado pela ResultaAI.\nContato: ${p.contact_nome || "-"}\nServiço: ${p.servico || "-"}`,
            inicio: inicio.toISOString(),
            fim: fim.toISOString(),
        });
    }

    let confirmacao = null;
    if (p.confirmar_contato !== false) {
        confirmacao = await enviarConfirmacao(client, {
            organizationId: p.organization_id,
            contactId: p.contact_id,
            telefone: p.contact_telefone,
            contactNome: p.contact_nome,
            servico: p.servico,
            inicio,
        });
    }

    const saida = {
        appointment_id: appointment.id,
        status: appointment.status,
        data_hora: appointment.data_hora,
        duracao_minutos: config.duracao,
        evento_google: eventoGoogle?.ok ? eventoGoogle.id : null,
        confirmacao_enviada: !!confirmacao?.ok,
    };
    await writeLog(client, {
        organizationId: p.organization_id,
        agente: p.agente || "agente_atendimento",
        acao: "criar_agendamento",
        entrada: { data_hora: p.data_hora, servico: p.servico, status: appointment.status },
        saida,
        idempotencyKey: p.idempotency_key,
    });
    return saida;
}

export async function aprovarAgendamento(client, user, p) {
    assertOrgAccess(user, p.organization_id);
    const appointment = await client.entities.Appointment.get(p.appointment_id);
    if (appointment.organization_id !== p.organization_id) throw httpError("Agendamento de outra empresa", 403);
    const updated = await client.entities.Appointment.update(p.appointment_id, { status: "agendado" });

    const result = await registrarResultadoInterno(client, {
        organizationId: p.organization_id,
        tipo: "agendamento_confirmado",
        contatoNome: appointment.contact_nome,
        conversationId: appointment.conversation_id,
        appointmentId: appointment.id,
        evidencia: `Agendamento aprovado para ${appointment.data_hora}`,
        confirmar: false,
    });

    await writeLog(client, {
        organizationId: p.organization_id,
        agente: user.full_name || "gestor",
        acao: "aprovar_agendamento",
        entrada: { appointment_id: p.appointment_id },
        saida: { status: updated.status, result_id: result.id },
    });
    return { appointment_id: updated.id, status: updated.status, result_id: result.id };
}

export async function atualizarAgendamento(client, user, p) {
    assertOrgAccess(user, p.organization_id);
    const allowed = ["pendente_aprovacao", "agendado", "confirmado", "compareceu", "faltou", "cancelado"];
    if (!allowed.includes(p.status)) throw httpError("Status inválido", 400);

    const appointment = await client.entities.Appointment.get(p.appointment_id);
    if (appointment.organization_id !== p.organization_id) throw httpError("Agendamento de outra empresa", 403);
    const updated = await client.entities.Appointment.update(p.appointment_id, { status: p.status });

    let resultId = null;
    if (p.status === "compareceu") {
        const existing = await pageItems(
            await client.entities.ResultEvent.filter(
                { organization_id: p.organization_id, appointment_id: appointment.id },
                { limit: 1 }
            )
        );
        const fim = new Date(Date.now() + 7 * DAY).toISOString();
        if (existing.length) {
            await client.entities.ResultEvent.update(existing[0].id, {
                status: "confirmado",
                data_fim_contestacao: fim,
            });
            resultId = existing[0].id;
        } else {
            const created = await registrarResultadoInterno(client, {
                organizationId: p.organization_id,
                tipo: "agendamento_confirmado",
                contatoNome: appointment.contact_nome,
                conversationId: appointment.conversation_id,
                appointmentId: appointment.id,
                evidencia: "Contato compareceu ao agendamento",
                confirmar: true,
            });
            resultId = created.id;
        }
    }

    await writeLog(client, {
        organizationId: p.organization_id,
        agente: user.full_name || "operador",
        acao: "atualizar_agendamento",
        entrada: { appointment_id: p.appointment_id, status: p.status },
        saida: { status: updated.status, result_id: resultId },
    });
    return { appointment_id: updated.id, status: updated.status, result_id: resultId };
}

export async function contestarResultado(client, user, p) {
    assertOrgAccess(user, p.organization_id);
    const cached = await readIdempotent(client, p.organization_id, "contestar_resultado", p.idempotency_key);
    if (cached) return { ...cached, idempotente: true };

    if (!p.motivo || String(p.motivo).trim().length < 5) {
        throw httpError("Descreva o motivo da contestação", 400);
    }

    const result = await client.entities.ResultEvent.get(p.result_id);
    if (result.organization_id !== p.organization_id) throw httpError("Resultado de outra empresa", 403);
    if (!["pendente", "confirmado"].includes(result.status)) {
        throw httpError("Este resultado não está mais em contestação", 400);
    }
    if (result.data_fim_contestacao && new Date(result.data_fim_contestacao) < new Date()) {
        throw httpError("A janela de contestação de 7 dias terminou", 400);
    }

    const updated = await client.entities.ResultEvent.update(p.result_id, {
        status: "contestado",
        contestacao_motivo: String(p.motivo).trim(),
        contestado_em: new Date().toISOString(),
    });

    const saida = { result_id: updated.id, status: updated.status };
    await writeLog(client, {
        organizationId: p.organization_id,
        agente: user.full_name || "gestor",
        acao: "contestar_resultado",
        entrada: { result_id: p.result_id, motivo: p.motivo },
        saida,
        idempotencyKey: p.idempotency_key,
    });
    return saida;
}

export async function pausarServico(client, user, p) {
    assertOrgAccess(user, p.organization_id);
    const cached = await readIdempotent(client, p.organization_id, "pausar_servico", p.idempotency_key);
    if (cached) return { ...cached, idempotente: true };

    const instances = await pageItems(
        await client.entities.ServiceInstance.filter(
            { organization_id: p.organization_id, tipo_servico: "atendimento_agendamento" },
            { limit: 1 }
        )
    );
    if (!instances.length) throw httpError("Serviço de atendimento não encontrado", 404);

    const ativo = p.ativo !== false;
    const updated = await client.entities.ServiceInstance.update(instances[0].id, {
        ativo,
        pausado_em: ativo ? "" : new Date().toISOString(),
        pausado_motivo: ativo ? "" : p.motivo || "Pausado pelo gestor",
    });

    const saida = { service_id: updated.id, ativo: updated.ativo };
    await writeLog(client, {
        organizationId: p.organization_id,
        agente: user.full_name || "gestor",
        acao: "pausar_servico",
        entrada: { ativo, motivo: p.motivo },
        saida,
        idempotencyKey: p.idempotency_key,
    });
    return saida;
}

export async function atualizarServico(client, user, p) {
    assertOrgAccess(user, p.organization_id);
    const instances = await pageItems(
        await client.entities.ServiceInstance.filter(
            { organization_id: p.organization_id, tipo_servico: "atendimento_agendamento" },
            { limit: 1 }
        )
    );
    if (!instances.length) throw httpError("Serviço de atendimento não encontrado", 404);

    const patch = {};
    if (p.nivel_autonomia) patch.nivel_autonomia = p.nivel_autonomia;
    if (p.configuracoes) patch.configuracoes = { ...(instances[0].configuracoes || {}), ...p.configuracoes };
    const updated = await client.entities.ServiceInstance.update(instances[0].id, patch);

    const orgPatch = {};
    if (p.tom_de_voz !== undefined) orgPatch.tom_de_voz = p.tom_de_voz;
    if (p.horario_funcionamento !== undefined) orgPatch.horario_funcionamento = p.horario_funcionamento;
    if (p.custo_funcionario_equivalente !== undefined) {
        orgPatch.custo_funcionario_equivalente = Number(p.custo_funcionario_equivalente) || 0;
    }
    if (p.valor_minimo_mensal !== undefined) orgPatch.valor_minimo_mensal = Number(p.valor_minimo_mensal) || 0;
    if (p.precos) orgPatch.precos = p.precos;
    const org = Object.keys(orgPatch).length
        ? await client.entities.Organization.update(p.organization_id, orgPatch)
        : null;

    await writeLog(client, {
        organizationId: p.organization_id,
        agente: user.full_name || "gestor",
        acao: "atualizar_servico",
        entrada: { nivel_autonomia: p.nivel_autonomia, tom_de_voz: p.tom_de_voz },
        saida: { service_id: updated.id, org_atualizada: !!org },
    });
    return { service: updated, organization: org };
}

export async function assumirConversa(client, user, p) {
    assertOrgAccess(user, p.organization_id);
    const updated = await client.entities.Conversation.update(p.conversation_id, {
        status: "com_humano",
        assumido_por_nome: user.full_name || "Operador",
    });
    await writeLog(client, {
        organizationId: p.organization_id,
        agente: user.full_name || "operador",
        acao: "assumir_conversa",
        entrada: { conversation_id: p.conversation_id },
        saida: { status: updated.status },
    });
    return { conversation_id: updated.id, status: updated.status };
}

export async function devolverAoAgente(client, user, p) {
    assertOrgAccess(user, p.organization_id);
    const updated = await client.entities.Conversation.update(p.conversation_id, {
        status: "aberta",
        assumido_por_nome: "",
        sugestao_pendente: "",
    });
    await writeLog(client, {
        organizationId: p.organization_id,
        agente: user.full_name || "operador",
        acao: "devolver_ao_agente",
        entrada: { conversation_id: p.conversation_id },
        saida: { status: updated.status },
    });
    return { conversation_id: updated.id, status: updated.status };
}

export async function criarContato(client, user, p) {
    assertOrgAccess(user, p.organization_id);
    if (!p.nome) throw httpError("Informe o nome do contato", 400);
    const contact = await client.entities.Contact.create({
        organization_id: p.organization_id,
        nome: p.nome,
        telefone: p.telefone || "",
        email: p.email || "",
        origem: p.origem || "whatsapp",
        status: "novo",
        interesse: "",
        urgencia: "media",
    });
    await writeLog(client, {
        organizationId: p.organization_id,
        agente: user.full_name || "sistema",
        acao: "criar_contato",
        entrada: { nome: p.nome },
        saida: { contact_id: contact.id },
    });
    return { contact_id: contact.id, nome: contact.nome };
}

export async function gerarFaturaMensal(client, user, p) {
    assertOrgAccess(user, p.organization_id);
    const cached = await readIdempotent(client, p.organization_id, "gerar_fatura_mensal", p.idempotency_key);
    if (cached) return { ...cached, idempotente: true };

    const now = new Date();
    const periodo =
        p.periodo ||
        `${new Date(now.getFullYear(), now.getMonth() - 1, 1).getFullYear()}-${String(
            new Date(now.getFullYear(), now.getMonth() - 1, 1).getMonth() + 1
        ).padStart(2, "0")}`;

    const existing = await pageItems(
        await client.entities.Invoice.filter({ organization_id: p.organization_id, periodo }, { limit: 1 })
    );
    if (existing.length) throw httpError("Já existe fatura para este período", 400);

    const candidates = await pageItems(
        await client.entities.ResultEvent.filter(
            { organization_id: p.organization_id, status: "confirmado" },
            { limit: 500, sort: "data_ocorrencia" }
        )
    );
    const billable = candidates.filter(
        (r) => !r.invoice_id && r.data_fim_contestacao && new Date(r.data_fim_contestacao) <= now
    );

    if (!billable.length) throw httpError("Nenhum resultado cobrável neste período", 400);

    const org = await client.entities.Organization.get(p.organization_id);
    const total = billable.reduce((sum, r) => sum + Number(r.valor_unitario || 0), 0);
    const minimo = Number(org?.valor_minimo_mensal || 0);
    const finalTotal = Math.max(total, minimo);
    const agendamentos = billable.filter((r) => r.tipo === "agendamento_confirmado").length;
    const leads = billable.filter((r) => r.tipo === "lead_qualificado").length;
    const relatorios = billable.filter((r) => r.tipo === "relatorio_entregue").length;

    const invoice = await client.entities.Invoice.create({
        organization_id: p.organization_id,
        periodo,
        periodo_inicio: `${periodo}-01`,
        periodo_fim: `${periodo}-31`,
        itens: billable.map((r) => ({
            result_id: r.id,
            tipo: r.tipo,
            contato_nome: r.contato_nome,
            valor: r.valor_unitario,
            data_ocorrencia: r.data_ocorrencia,
        })),
        total: finalTotal,
        status: "aberta",
        totais: { agendamentos, leads, relatorios, resultados: billable.length, minimo_aplicado: finalTotal > total },
        resumo_texto: `Em ${periodo}, a ResultaAI entregou ${billable.length} resultados para ${org.nome}: ${agendamentos} agendamentos confirmados, ${leads} leads qualificados e ${relatorios} relatórios. Todos passaram pela janela de contestação de 7 dias sem objeção. Total de R$ ${finalTotal
            .toFixed(2)
            .replace(".", ",")}${finalTotal > total ? " (valor mínimo mensal aplicado)" : ""}.`,
        gerada_em: new Date().toISOString(),
    });

    await client.entities.ResultEvent.bulkUpdate(
        billable.map((r) => ({ id: r.id, status: "cobrado", invoice_id: invoice.id }))
    );

    const saida = { invoice_id: invoice.id, periodo, total: finalTotal, resultados: billable.length };
    await writeLog(client, {
        organizationId: p.organization_id,
        agente: "agente_relatorios",
        acao: "gerar_fatura_mensal",
        entrada: { periodo },
        saida,
        idempotencyKey: p.idempotency_key,
    });
    return saida;
}

export async function calcularCustoPorResultado(client, user, p) {
    assertOrgAccess(user, p.organization_id);
    const now = new Date();
    const inicio = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

    const custos = await pageItems(
        await client.entities.UsageCost.filter(
            { organization_id: p.organization_id, data: { $gte: inicio } },
            { limit: 500 }
        )
    );
    const resultados = await pageItems(
        await client.entities.ResultEvent.filter(
            { organization_id: p.organization_id, data_ocorrencia: { $gte: inicio } },
            { limit: 500 }
        )
    );
    const custoTotal = custos.reduce((sum, c) => sum + Number(c.custo_ia || 0), 0);
    const receita = resultados.reduce((sum, r) => sum + Number(r.valor_unitario || 0), 0);
    const porResultado = resultados.length ? custoTotal / resultados.length : 0;

    return {
        organization_id: p.organization_id,
        custo_total: Number(custoTotal.toFixed(2)),
        resultados: resultados.length,
        custo_por_resultado: Number(porResultado.toFixed(4)),
        receita_potencial: Number(receita.toFixed(2)),
    };
}