export function pageItems(result) {
    if (Array.isArray(result)) return result;
    return result?.items ?? [];
}