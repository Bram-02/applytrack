import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, toQuery } from "./api";
import type {
  Application,
  ApplicationInput,
  ApplicationPage,
  ApplicationStatus,
  Stats,
  StatusChange,
} from "./types";

export type ListParams = {
  q?: string;
  status?: string;
  sort?: string;
  order?: "asc" | "desc";
  page?: number;
  pageSize?: number;
};

export const keys = {
  all: ["applications"] as const,
  list: (params: ListParams) => ["applications", "list", params] as const,
  stats: ["applications", "stats"] as const,
  history: (id: string) => ["applications", "history", id] as const,
};

export function useApplications(params: ListParams) {
  return useQuery({
    queryKey: keys.list(params),
    queryFn: ({ signal }) => api<ApplicationPage>(`/applications${toQuery(params)}`, { signal }),
    placeholderData: (previous) => previous, // keep the table steady while typing
  });
}

export function useStats() {
  return useQuery({
    queryKey: keys.stats,
    queryFn: ({ signal }) => api<Stats>("/applications/stats", { signal }),
  });
}

export function useHistory(id: string | undefined) {
  return useQuery({
    queryKey: keys.history(id ?? ""),
    queryFn: ({ signal }) =>
      api<{ history: StatusChange[] }>(`/applications/${id}/history`, { signal }).then((r) => r.history),
    enabled: Boolean(id),
  });
}

/** Any write can change lists, the board and the stats, so refresh them all. */
function useInvalidateAll() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: keys.all });
}

export function useCreateApplication() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: (input: ApplicationInput) =>
      api<{ application: Application }>("/applications", { method: "POST", body: input }).then(
        (r) => r.application,
      ),
    onSuccess: invalidate,
  });
}

export function useUpdateApplication() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<ApplicationInput> }) =>
      api<{ application: Application }>(`/applications/${id}`, { method: "PATCH", body: input }).then(
        (r) => r.application,
      ),
    onSuccess: invalidate,
  });
}

export function useDeleteApplication() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: (id: string) => api<void>(`/applications/${id}`, { method: "DELETE" }),
    onSuccess: invalidate,
  });
}

export function useChangeStatus() {
  const invalidate = useInvalidateAll();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: ApplicationStatus }) =>
      api<{ application: Application }>(`/applications/${id}/status`, {
        method: "PATCH",
        body: { status },
      }).then((r) => r.application),
    onSettled: invalidate,
  });
}
