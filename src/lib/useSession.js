import { useQuery } from "@tanstack/react-query";
import { bootstrapSession } from "@/lib/server-fns";

export function useSession() {
    return useQuery({
        queryKey: ["resultaai", "session"],
        queryFn: () => bootstrapSession(),
        staleTime: 30000,
        retry: false,
    });
}