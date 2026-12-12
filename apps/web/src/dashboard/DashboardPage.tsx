import { Link } from "react-router";
import { useAuth } from "../auth/AuthContext";
import { FlapText } from "../components/FlapText";
import { PageHeader } from "../components/AppLayout";
import { useStats } from "../lib/queries";
import { STAGES, stageOf } from "../lib/stages";
import type { Stats, UpcomingDeadline } from "../lib/types";

const dueFormat = new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", timeZone: "UTC" });

/** The signature element: upcoming deadlines as a split-flap departure board. */
function DeparturesBoard({ rows, days }: { rows: UpcomingDeadline[]; days: number }) {
  return (
    <section aria-labelledby="departures-title" className="rounded-xl bg-board p-4 text-flap sm:p-6">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="departures-title" className="font-display text-2xl font-semibold">
          Next deadlines
        </h2>
        <p className="text-sm text-flap-dim">Next {days} days, open applications only</p>
      </div>

      {rows.length === 0 ? (
        <div className="rounded-lg bg-board-row px-4 py-8 text-center">
          <FlapText text="All clear" size="sm" />
          <p className="mt-3 text-sm text-flap-dim">
            Nothing due soon. Add a deadline to an application to see it here.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-separate border-spacing-y-1.5 text-left">
            <thead className="font-display text-sm text-flap-dim">
              <tr>
                <th scope="col" className="px-3 pb-1 font-medium">Due</th>
                <th scope="col" className="px-3 pb-1 font-medium">Company</th>
                <th scope="col" className="hidden px-3 pb-1 font-medium sm:table-cell">Stage</th>
                <th scope="col" className="px-3 pb-1 text-right font-medium">Days left</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => {
                const stage = stageOf(row.status);
                return (
                  <tr
                    key={row.id}
                    className="flap-in bg-board-row"
                    style={{ animationDelay: `${index * 70}ms` }}
                  >
                    <td className="rounded-l-md px-2 py-2.5 sm:px-3">
                      <FlapText text={dueFormat.format(new Date(row.deadline))} size="sm" />
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="block font-display text-xl leading-tight">{row.company}</span>
                      <span className="block text-sm text-flap-dim">{row.position}</span>
                    </td>
                    <td className="hidden px-3 py-2.5 font-display text-lg sm:table-cell">
                      <span className="inline-flex items-center gap-2">
                        <span aria-hidden="true" className="size-2 rounded-full" style={{ background: stage.color }} />
                        {stage.label}
                      </span>
                    </td>
                    <td className="rounded-r-md px-2 py-2.5 text-right sm:px-3">
                      <FlapText
                        text={String(row.daysLeft).padStart(2, "0")}
                        size="sm"
                        className={row.daysLeft <= 3 ? "[&_.flap]:text-[#ff9b85]" : undefined}
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function Pipeline({ stats }: { stats: Stats }) {
  const total = stats.total || 1;
  return (
    <section aria-labelledby="pipeline-title">
      <h2 id="pipeline-title" className="font-display text-2xl font-semibold">
        Pipeline
      </h2>
      <div
        className="mt-3 flex h-4 overflow-hidden rounded-full bg-ink/10"
        role="img"
        aria-label={STAGES.map((s) => `${s.label} ${stats.byStatus[s.value]}`).join(", ")}
      >
        {STAGES.map((stage) =>
          stats.byStatus[stage.value] ? (
            <span
              key={stage.value}
              style={{ width: `${(stats.byStatus[stage.value] / total) * 100}%`, background: stage.color }}
            />
          ) : null,
        )}
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-4">
        {STAGES.map((stage) => (
          <li key={stage.value} className="flex items-center justify-between gap-3 border-b border-line pb-2">
            <span className="inline-flex items-center gap-2 text-sm">
              <span aria-hidden="true" className="size-2 rounded-full" style={{ background: stage.color }} />
              {stage.label}
            </span>
            <span className="font-display text-xl font-semibold">{stats.byStatus[stage.value]}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Numbers({ stats }: { stats: Stats }) {
  const items = [
    { label: "Sent", value: String(stats.submitted), note: "Everything except wishlist" },
    { label: "Still in progress", value: String(stats.active), note: "Applied up to offer" },
    { label: "Response rate", value: `${stats.responseRate}%`, note: "Reached a test, interview, offer or rejection" },
    { label: "Offer rate", value: `${stats.offerRate}%`, note: "Offers and acceptances" },
  ];
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-5 lg:grid-cols-4">
      {items.map((item) => (
        <div key={item.label}>
          <dt className="text-sm text-ink-soft">{item.label}</dt>
          <dd className="font-display text-4xl font-semibold leading-tight">{item.value}</dd>
          <dd className="text-xs text-ink-soft">{item.note}</dd>
        </div>
      ))}
    </dl>
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const { data: stats, isPending, isError, error } = useStats();
  const firstName = user?.name.split(" ")[0] ?? "";

  const summary = stats
    ? stats.total === 0
      ? "Nothing tracked yet."
      : `${stats.active} in progress, ${stats.upcomingDeadlines.length} due in the next ${stats.days} days.`
    : undefined;

  return (
    <>
      <PageHeader title={`Hi, ${firstName}`} description={summary} />

      {isPending && <p role="status" className="py-10 text-ink-soft">Loading your numbers…</p>}
      {isError && (
        <p role="alert" className="rounded-md border border-danger/30 bg-danger/5 p-4 text-danger">
          {error.message}
        </p>
      )}

      {stats && stats.total === 0 && (
        <div className="rounded-lg border border-dashed border-line px-6 py-14 text-center">
          <p className="font-display text-2xl font-semibold">Your board is empty</p>
          <p className="mt-1 text-ink-soft">Add the applications you have sent so far to see your pipeline.</p>
          <Link
            to="/applications"
            className="mt-5 inline-block rounded-md bg-stamp px-4 py-2 text-sm font-semibold text-white hover:bg-stamp-deep"
          >
            Go to applications
          </Link>
        </div>
      )}

      {stats && stats.total > 0 && (
        <div className="grid min-w-0 grid-cols-1 gap-10 [&>*]:min-w-0">
          <DeparturesBoard rows={stats.upcomingDeadlines} days={stats.days} />
          <Numbers stats={stats} />
          <Pipeline stats={stats} />
        </div>
      )}
    </>
  );
}
