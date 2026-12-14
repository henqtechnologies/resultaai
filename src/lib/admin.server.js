function items(result) {
    if (Array.isArray(result)) return result;
    return result?.items ?? [];
}

export async function getAdminOverview(client) {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

    const [orgsRes, resAgg, costAgg, invoicesRes, resultsRes] = await Promise.all([
        client.entities.Organization.list({ sort: "created_date", limit: 200 }),
        client.entities.ResultEvent.aggregate({
            query: { data_ocorrencia: { $gte: startOfMonth } },
            groupBy: "organization_id",
            sum: ["valor_unitario"],
        }),
        client.entities.UsageCost.aggregate({
            query: { data: { $gte: startOfMonth } },
            groupBy: "organization_id",
            sum: ["custo_ia"],
        }),
        client.entities.Invoice.list({ sort: "-gerada_em", limit: 100 }),
        client.entities.ResultEvent.filter({ data_ocorrencia: { $gte: startOfMonth } }, { limit: 1000 }),
    ]);

    const orgs = items(orgsRes);
    const resRows = resAgg?.rows || [];
    const costRows = costAgg?.rows || [];
    const invoices = items(invoicesRes);
    const results = items(resultsRes);

    const rows = orgs.map((org) => {
        const res = resRows.find((row) => row.organization_id === org.id) || {};
        const cost = costRows.find((row) => row.organization_id === org.id) || {};
        const receita = Number(res.sum_valor_unitario || 0);
        const custo = Number(cost.sum_custo_ia || 0);
        return {
            id: org.id,
            nome: org.nome,
            nicho: org.nicho,
            status: org.status,
            plano: org.plano,
            resultados: Number(res.count || 0),
            receita,
            custo,
            margem: receita - custo,
            margem_pct: receita > 0 ? ((receita - custo) / receita) * 100 : 0,
        };
    });

    const receita = rows.reduce((sum, row) => sum + row.receita, 0);
    const custo = rows.reduce((sum, row) => sum + row.custo, 0);
    const porTipo = results.reduce((acc, r) => {
        acc[r.tipo] = (acc[r.tipo] || 0) + 1;
        return acc;
    }, {});

    return {
        clientes_ativos: orgs.filter((org) => org.status === "ativo").length,
        clientes_total: orgs.length,
        resultados_total: results.length,
        resultados_por_tipo: porTipo,
        receita,
        custo,
        margem: receita - custo,
        margem_pct: receita > 0 ? ((receita - custo) / receita) * 100 : 0,
        faturas_abertas: invoices.filter((inv) => inv.status !== "paga").length,
        faturas_total: invoices.reduce((sum, inv) => sum + Number(inv.total || 0), 0),
        clientes: rows,
    };
}