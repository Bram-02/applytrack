import { stageOf } from "../lib/stages";
import type { ApplicationStatus } from "../lib/types";

export function StatusChip({ status }: { status: ApplicationStatus }) {
  const stage = stageOf(status);
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-sm font-medium">
      <span aria-hidden="true" className="size-2 rounded-full" style={{ background: stage.color }} />
      {stage.label}
    </span>
  );
}
