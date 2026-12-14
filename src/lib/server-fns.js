import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireUser } from "@/lib/auth-middleware";
import { executeOperation } from "@/lib/execute.server";
import { getAdminOverview } from "@/lib/admin.server";

export const bootstrapSession = createServerFn({ method: "GET" })
    .middleware([requireUser])
    .handler(async ({ context }) => {
        const client = context.getBase44().asServiceRole;
        const user = context.user;

        const orgsRes = await client.entities.Organization.list({ sort: "created_date", limit: 200 });
        const orgs = Array.isArray(orgsRes) ? orgsRes : orgsRes?.items || [];

        const isAdmin = user.role === "admin";
        const papel = isAdmin ? "platform_admin" : user.papel || "gestor";
        let organizationId = user.organization_id || "";
        if (!isAdmin && !organizationId) organizationId = orgs[0]?.id || "";

        if (papel !== user.papel || organizationId !== (user.organization_id || "")) {
            await client.entities.User.update(user.id, {
                papel,
                organization_id: organizationId,
            });
        }

        const own = orgs.find((org) => org.id === organizationId) || null;

        return {
            user: {
                id: user.id,
                full_name: user.full_name || user.email,
                email: user.email,
                role: user.role,
                papel,
                organization_id: organizationId,
            },
            papel,
            org: isAdmin ? own || orgs[0] || null : own,
            orgs: isAdmin ? orgs : own ? [own] : [],
        };
    });

export const runOperation = createServerFn({ method: "POST" })
    .middleware([requireUser])
    .validator(
        z.object({
            acao: z.string().min(1).max(60),
            organization_id: z.string().min(1).max(120),
            payload: z.any().optional(),
            idempotency_key: z.string().max(140).optional(),
        })
    )
    .handler(async ({ data, context }) => executeOperation(context, data));

export const adminOverview = createServerFn({ method: "GET" })
    .middleware([requireUser])
    .handler(async ({ context }) => {
        if (context.user.role !== "admin") {
            throw Object.assign(new Error("Apenas administradores da plataforma"), { status: 403 });
        }
        return getAdminOverview(context.getBase44().asServiceRole);
    });