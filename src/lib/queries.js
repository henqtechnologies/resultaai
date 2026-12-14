import { useQuery } from "@tanstack/react-query";
import { base44 } from "@/api/base44Client";

export function pageItems(result) {
    if (Array.isArray(result)) return result;
    return result?.items ?? [];
}

export async function fetchList(entity, query = {}, options = {}) {
    const client = base44.entities[entity];
    return pageItems(await client.filter(query, options));
}

export function useOrgList(entity, orgId, query = {}, options = {}) {
    return useQuery({
        queryKey: [entity, orgId, JSON.stringify(query), JSON.stringify(options)],
        queryFn: () => fetchList(entity, { organization_id: orgId, ...query }, options),
        enabled: !!orgId,
    });
}

export function useOrgRecord(entity, orgId, query = {}) {
    return useQuery({
        queryKey: [entity, "one", orgId, JSON.stringify(query)],
        queryFn: async () => {
            const rows = await fetchList(entity, { organization_id: orgId, ...query }, { limit: 1 });
            return rows[0] || null;
        },
        enabled: !!orgId,
    });
}