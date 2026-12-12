import clsx from "clsx";
import { ChevronLeft, ChevronRight, ExternalLink, Plus, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { PageHeader } from "../components/AppLayout";
import { StatusChip } from "../components/StatusChip";
import { Button } from "../components/ui";
import { useDebouncedValue } from "../hooks/useDebouncedValue";
import { daysUntil, describeDaysLeft, formatDate } from "../lib/format";
import { useApplications, type ListParams } from "../lib/queries";
import { STAGES } from "../lib/stages";
import type { Application } from "../lib/types";
import { ApplicationDialog } from "./ApplicationDialog";

const SORTS = [
  { value: "updatedAt:desc", label: "Recently updated" },
  { value: "deadline:asc", label: "Deadline, soonest first" },
  { value: "appliedAt:desc", label: "Applied, newest first" },
  { value: "company:asc", label: "Company, A–Z" },
];

const PAGE_SIZE = 15;

function DeadlineCell({ deadline, closed }: { deadline: string | null; closed: boolean }) {
  if (!deadline) return <span className="text-ink-soft">—</span>;
  const days = daysUntil(deadline);
  const urgent = !closed && days >= 0 && days <= 3;
  return (
    <span className="whitespace-nowrap">
      {formatDate(deadline)}
      {!closed && (
        <span className={clsx("block text-xs", urgent ? "font-semibold text-danger" : "text-ink-soft")}>
          {describeDaysLeft(days)}
        </span>
      )}
    </span>
  );
}

export function ApplicationsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState(searchParams.get("q") ?? "");
  const debouncedSearch = useDebouncedValue(search.trim());
  const [editing, setEditing] = useState<Application | "new" | null>(null);

  const status = searchParams.get("status") ?? "";
  const sortValue = searchParams.get("sort") ?? "updatedAt:desc";
  const page = Number(searchParams.get("page") ?? "1") || 1;

  // Filters live in the URL so a filtered view can be bookmarked or shared
  function updateParams(changes: Record<string, string | null>) {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        for (const [key, value] of Object.entries(changes)) {
          if (value) next.set(key, value);
          else next.delete(key);
        }
        return next;
      },
      { replace: true },
    );
  }

  useEffect(() => {
    if ((searchParams.get("q") ?? "") !== debouncedSearch) {
      updateParams({ q: debouncedSearch || null, page: null });
    }
  }, [debouncedSearch]);

  const [sort, order] = sortValue.split(":") as [string, "asc" | "desc"];
  const params: ListParams = {
    q: searchParams.get("q") ?? undefined,
    status: status || undefined,
    sort,
    order,
    page,
    pageSize: PAGE_SIZE,
  };
  const { data, isPending, isError, error, isFetching } = useApplications(params);
  const filtered = Boolean(params.q || params.status);

  return (
    <>
      <PageHeader
        title="Applications"
        description={data ? `${data.total} ${data.total === 1 ? "application" : "applications"}` : undefined}
        actions={
          <Button onClick={() => setEditing("new")}>
            <Plus className="size-4" aria-hidden="true" />
            Add application
          </Button>
        }
      />

      <div className="mb-4 flex flex-wrap gap-3">
        <label className="relative min-w-60 flex-1">
          <span className="sr-only">Search company or position</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search company or position"
            className="w-full rounded-md border border-line bg-sheet py-2 pl-9 pr-3 outline-none focus:border-stamp focus:ring-2 focus:ring-stamp/20"
          />
        </label>
        <label>
          <span className="sr-only">Stage</span>
          <select
            value={status}
            onChange={(event) => updateParams({ status: event.target.value || null, page: null })}
            className="rounded-md border border-line bg-sheet px-3 py-2 outline-none focus:border-stamp"
          >
            <option value="">All stages</option>
            {STAGES.map((stage) => (
              <option key={stage.value} value={stage.value}>
                {stage.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="sr-only">Sort by</span>
          <select
            value={sortValue}
            onChange={(event) => updateParams({ sort: event.target.value, page: null })}
            className="rounded-md border border-line bg-sheet px-3 py-2 outline-none focus:border-stamp"
          >
            {SORTS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      {isError && (
        <p role="alert" className="rounded-md border border-danger/30 bg-danger/5 p-4 text-danger">
          {error.message}
        </p>
      )}

      {isPending && <p role="status" className="py-10 text-ink-soft">Loading applications…</p>}

      {data && data.items.length === 0 && (
        <div className="rounded-lg border border-dashed border-line px-6 py-14 text-center">
          {filtered ? (
            <>
              <p className="font-display text-2xl font-semibold">No applications match</p>
              <p className="mt-1 text-ink-soft">Try another search or stage.</p>
            </>
          ) : (
            <>
              <p className="font-display text-2xl font-semibold">No applications yet</p>
              <p className="mt-1 text-ink-soft">Add the first one you sent, and its deadline if it has one.</p>
              <Button className="mt-5" onClick={() => setEditing("new")}>
                <Plus className="size-4" aria-hidden="true" />
                Add application
              </Button>
            </>
          )}
        </div>
      )}

      {data && data.items.length > 0 && (
        <div className={clsx("overflow-hidden rounded-lg border border-line bg-sheet transition-opacity", isFetching && "opacity-70")}>
          <table className="w-full text-left text-[0.95rem]">
            <thead className="border-b border-line bg-paper/60 text-sm text-ink-soft">
              <tr>
                <th scope="col" className="px-4 py-2.5 font-medium">Company</th>
                <th scope="col" className="px-4 py-2.5 font-medium">Stage</th>
                <th scope="col" className="hidden px-4 py-2.5 font-medium md:table-cell">Found via</th>
                <th scope="col" className="hidden px-4 py-2.5 font-medium sm:table-cell">Applied</th>
                <th scope="col" className="px-4 py-2.5 font-medium">Deadline</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.items.map((app) => {
                const closed = ["ACCEPTED", "REJECTED", "WITHDRAWN"].includes(app.status);
                return (
                  <tr key={app.id} className="hover:bg-paper/60">
                    <td className="px-4 py-3">
                      <button
                        onClick={() => setEditing(app)}
                        className="text-left font-semibold hover:text-stamp hover:underline underline-offset-4"
                      >
                        {app.company}
                      </button>
                      <span className="flex items-center gap-1.5 text-sm text-ink-soft">
                        {app.position}
                        {app.jobUrl && (
                          <a href={app.jobUrl} target="_blank" rel="noreferrer" aria-label={`Job posting for ${app.company}`} className="hover:text-stamp">
                            <ExternalLink className="size-3.5" aria-hidden="true" />
                          </a>
                        )}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <StatusChip status={app.status} />
                    </td>
                    <td className="hidden px-4 py-3 text-ink-soft md:table-cell">{app.source ?? "—"}</td>
                    <td className="hidden whitespace-nowrap px-4 py-3 sm:table-cell">{formatDate(app.appliedAt)}</td>
                    <td className="px-4 py-3">
                      <DeadlineCell deadline={app.deadline} closed={closed} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {data && data.totalPages > 1 && (
        <nav aria-label="Pagination" className="mt-4 flex items-center justify-end gap-2 text-sm">
          <span className="mr-2 text-ink-soft">
            Page {data.page} of {data.totalPages}
          </span>
          <Button variant="quiet" disabled={page <= 1} onClick={() => updateParams({ page: String(page - 1) })}>
            <ChevronLeft className="size-4" aria-hidden="true" />
            Previous
          </Button>
          <Button
            variant="quiet"
            disabled={page >= data.totalPages}
            onClick={() => updateParams({ page: String(page + 1) })}
          >
            Next
            <ChevronRight className="size-4" aria-hidden="true" />
          </Button>
        </nav>
      )}

      {editing && (
        <ApplicationDialog
          application={editing === "new" ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}
