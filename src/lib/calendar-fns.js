import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { assertOrgAccess } from "@/lib/ops.server";
import { listarEventosGoogle } from "@/lib/google-calendar.server";
import { CALENDAR_CONNECTOR_ID } from "@/lib/calendar-config";

const DAY = 86400000;

export const getGoogleAgenda = createServerFn({ method: "GET" })
    .middleware([requireUser])
    .validator(z.object({ organization_id: z.string().min(1) }))
    .handler(async ({ data, context }) => {
        assertOrgAccess(context.user, data.organization_id);
        if (!CALENDAR_CONNECTOR_ID) {
            return { configurado: false, conectado: false, eventos: [], erro: null };
        }
        const client = context.getBase44().asServiceRole;
        const agora = new Date();
        const resultado = await listarEventosGoogle(
            client,
            agora.toISOString(),
            new Date(agora.getTime() + 14 * DAY).toISOString()
        );
        return {
            configurado: true,
            conectado: resultado.conectado,
            erro: resultado.erro || null,
            eventos: (resultado.eventos || []).slice(0, 6),
        };
    });