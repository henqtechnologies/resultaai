import { createFileRoute } from "@tanstack/react-router";
import { requireUserRoute } from "@/lib/auth-middleware";
import { executeOperation } from "@/lib/execute.server";

export const Route = createFileRoute("/api/calcular_custo_por_resultado")({
    server: {
        middleware: [requireUserRoute],
        handlers: {
            POST: async ({ request, context }) => {
                const body = await request.json().catch(() => ({}));
                try {
                    return Response.json(await executeOperation(context, { ...body, acao: "calcular_custo_por_resultado" }));
                } catch (error) {
                    return Response.json({ error: error.message }, { status: error.status || 500 });
                }
            },
        },
    },
});