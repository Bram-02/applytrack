import type { ReactNode } from "react";
import { FlapText } from "../components/FlapText";

// Illustrative rows for the sign-in screen (fictional companies).
const SAMPLE_ROWS = [
  { company: "Nusantara Tech", position: "Backend intern", stage: "Interview", when: "Thu" },
  { company: "Danau Labs", position: "Frontend intern", stage: "Online test", when: "Mon" },
  { company: "Sinar Logistik", position: "DevOps intern", stage: "Applied", when: "—" },
];

/** Split screen: a small departure board on the left, the form on the right. */
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="flex flex-col justify-between gap-10 bg-board px-6 py-8 text-flap sm:px-10 lg:py-12">
        <div className="lg:hidden">
          <FlapText text="ApplyTrack" size="md" />
        </div>
        <div className="hidden lg:block">
          <FlapText text="ApplyTrack" size="lg" />
        </div>

        <div className="hidden lg:block">
          <p className="mb-4 font-display text-xl text-flap-dim">Every application, one board</p>
          <table className="w-full border-separate border-spacing-y-1.5 font-display text-lg">
            <caption className="sr-only">Example of tracked applications</caption>
            <thead className="text-left text-sm text-flap-dim">
              <tr>
                <th className="pb-1 font-medium">Company</th>
                <th className="pb-1 font-medium">Stage</th>
                <th className="pb-1 text-right font-medium">Next</th>
              </tr>
            </thead>
            <tbody>
              {SAMPLE_ROWS.map((row) => (
                <tr key={row.company} className="bg-board-row">
                  <td className="rounded-l px-3 py-2">
                    <span className="block text-flap">{row.company}</span>
                    <span className="block text-sm text-flap-dim">{row.position}</span>
                  </td>
                  <td className="px-3 py-2">{row.stage}</td>
                  <td className="rounded-r px-3 py-2 text-right">{row.when}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="hidden max-w-sm text-sm text-flap-dim lg:block">
          Track companies, stages and deadlines for your job and internship search.
        </p>
      </aside>

      <main className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">{children}</div>
      </main>
    </div>
  );
}
