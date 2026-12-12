import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type Announcements,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { useQueryClient } from "@tanstack/react-query";
import clsx from "clsx";
import { Plus } from "lucide-react";
import { useRef, useState } from "react";
import { ApplicationDialog } from "../applications/ApplicationDialog";
import { PageHeader } from "../components/AppLayout";
import { Button } from "../components/ui";
import { daysUntil, describeDaysLeft } from "../lib/format";
import { keys, useApplications, useChangeStatus, type ListParams } from "../lib/queries";
import { STAGES, stageOf, type Stage } from "../lib/stages";
import type { Application, ApplicationPage, ApplicationStatus } from "../lib/types";

// The board shows everything at once; 100 is the API's page limit.
const BOARD_PARAMS: ListParams = { sort: "updatedAt", order: "desc", pageSize: 100 };

const OPEN_STAGES = STAGES.filter((stage) => !stage.closed);
const CLOSED_STAGES = STAGES.filter((stage) => stage.closed);

function CardBody({ app }: { app: Application }) {
  const closed = stageOf(app.status).closed;
  const days = app.deadline ? daysUntil(app.deadline) : null;
  return (
    <>
      <span className="block font-semibold leading-snug">{app.company}</span>
      <span className="block text-sm leading-snug text-ink-soft">{app.position}</span>
      {days !== null && !closed && (
        <span
          className={clsx(
            "mt-2 inline-block rounded px-1.5 py-0.5 text-xs font-medium",
            days >= 0 && days <= 3 ? "bg-danger/10 text-danger" : "bg-ink/5 text-ink-soft",
          )}
        >
          {describeDaysLeft(days)}
        </span>
      )}
    </>
  );
}

function Card({ app, onOpen }: { app: Application; onOpen: (app: Application) => void }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: app.id });
  return (
    <li>
      <button
        ref={setNodeRef}
        style={{ transform: CSS.Translate.toString(transform) }}
        {...listeners}
        {...attributes}
        aria-roledescription="Draggable application"
        aria-describedby="board-instructions"
        onClick={() => onOpen(app)}
        className={clsx(
          "block w-full cursor-grab touch-none rounded-md border border-line bg-sheet p-3 text-left shadow-[0_1px_0_rgb(0_0_0/0.04)] hover:border-ink/30",
          isDragging && "opacity-30",
        )}
      >
        <CardBody app={app} />
      </button>
    </li>
  );
}

function Column({
  stage,
  apps,
  compact,
  onOpen,
  onAdd,
}: {
  stage: Stage;
  apps: Application[];
  compact?: boolean;
  onOpen: (app: Application) => void;
  onAdd?: (status: ApplicationStatus) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: stage.value });
  return (
    <section
      ref={setNodeRef}
      aria-label={`${stage.label}, ${apps.length}`}
      className={clsx(
        "flex min-w-0 flex-col rounded-lg border-t-4 bg-ink/[0.035] p-2 transition-colors",
        isOver && "bg-stamp/10",
        compact ? "min-h-20" : "min-h-64",
      )}
      style={{ borderTopColor: stage.color }}
    >
      <header className="flex items-center justify-between px-1 pb-2 pt-1">
        <h2 className="font-display text-xl font-semibold">
          {stage.label} <span className="font-sans text-sm font-normal text-ink-soft">{apps.length}</span>
        </h2>
        {onAdd && (
          <button
            onClick={() => onAdd(stage.value)}
            aria-label={`Add to ${stage.label}`}
            className="rounded p-1 text-ink-soft hover:bg-ink/5 hover:text-ink"
          >
            <Plus className="size-4" aria-hidden="true" />
          </button>
        )}
      </header>
      <ul className="grid gap-2">
        {apps.map((app) => (
          <Card key={app.id} app={app} onOpen={onOpen} />
        ))}
      </ul>
    </section>
  );
}

export function BoardPage() {
  const queryClient = useQueryClient();
  const { data, isPending, isError, error } = useApplications(BOARD_PARAMS);
  const changeStatus = useChangeStatus();
  const [activeId, setActiveId] = useState<string | null>(null);
  const [dialog, setDialog] = useState<{ app?: Application; status?: ApplicationStatus } | null>(null);
  // A drag ends with a click on the same card; this stops that click from opening the dialog
  const dragging = useRef(false);
  const openCard = (app: Application) => {
    if (!dragging.current) setDialog({ app });
  };

  const sensors = useSensors(
    // A small distance lets a click open the card without starting a drag
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    // Space moves a card; Enter stays free to open it
    useSensor(KeyboardSensor, {
      keyboardCodes: { start: ["Space"], cancel: ["Escape"], end: ["Space"] },
    }),
  );

  const apps = data?.items ?? [];
  const byStage = (status: ApplicationStatus) => apps.filter((app) => app.status === status);
  const active = apps.find((app) => app.id === activeId);
  const nameOf = (id: string | number) => apps.find((app) => app.id === id)?.company ?? "Application";
  const labelOf = (id: string | number) => STAGES.find((s) => s.value === id)?.label ?? String(id);

  const announcements: Announcements = {
    onDragStart: ({ active }) => `Picked up ${nameOf(active.id)}.`,
    onDragOver: ({ active, over }) =>
      over ? `${nameOf(active.id)} is over ${labelOf(over.id)}.` : `${nameOf(active.id)} is not over a stage.`,
    onDragEnd: ({ active, over }) =>
      over ? `${nameOf(active.id)} moved to ${labelOf(over.id)}.` : `${nameOf(active.id)} was dropped.`,
    onDragCancel: ({ active }) => `Moving ${nameOf(active.id)} was cancelled.`,
  };

  function handleDragStart(event: DragStartEvent) {
    dragging.current = true;
    setActiveId(String(event.active.id));
  }

  function finishDrag() {
    setActiveId(null);
    setTimeout(() => {
      dragging.current = false;
    }, 0);
  }

  function handleDragEnd(event: DragEndEvent) {
    finishDrag();
    const id = String(event.active.id);
    const status = event.over?.id as ApplicationStatus | undefined;
    const app = apps.find((a) => a.id === id);
    if (!app || !status || app.status === status) return;

    // Move the card right away; the server confirms (or the refetch puts it back)
    queryClient.setQueryData<ApplicationPage>(keys.list(BOARD_PARAMS), (page) =>
      page && { ...page, items: page.items.map((a) => (a.id === id ? { ...a, status } : a)) },
    );
    changeStatus.mutate({ id, status });
  }

  return (
    <>
      <PageHeader
        title="Board"
        description="Drag a card to the stage it has reached."
        actions={
          <Button onClick={() => setDialog({})}>
            <Plus className="size-4" aria-hidden="true" />
            Add application
          </Button>
        }
      />
      <p id="board-instructions" className="sr-only">
        Press enter to open an application. Press space to pick it up, use the arrow keys to move it
        to another stage, then press space again to drop it. Press escape to cancel.
      </p>

      {isPending && <p role="status" className="py-10 text-ink-soft">Loading board…</p>}
      {isError && (
        <p role="alert" className="rounded-md border border-danger/30 bg-danger/5 p-4 text-danger">
          {error.message}
        </p>
      )}
      {changeStatus.isError && (
        <p role="alert" className="mb-4 rounded-md border border-danger/30 bg-danger/5 p-3 text-sm text-danger">
          Could not move the application: {changeStatus.error.message}
        </p>
      )}

      {data && (
        <DndContext
          sensors={sensors}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
          onDragCancel={finishDrag}
          accessibility={{ announcements }}
        >
          <div className="-mx-4 overflow-x-auto px-4 pb-4 sm:-mx-8 sm:px-8">
            <div className="grid min-w-[68rem] grid-cols-[repeat(5,minmax(0,1fr))_minmax(0,0.9fr)] gap-3">
              {OPEN_STAGES.map((stage) => (
                <Column
                  key={stage.value}
                  stage={stage}
                  apps={byStage(stage.value)}
                  onOpen={openCard}
                  onAdd={(status) => setDialog({ status })}
                />
              ))}
              <div className="grid content-start gap-3">
                {CLOSED_STAGES.map((stage) => (
                  <Column
                    key={stage.value}
                    stage={stage}
                    apps={byStage(stage.value)}
                    compact
                    onOpen={openCard}
                  />
                ))}
              </div>
            </div>
          </div>
          <DragOverlay dropAnimation={null}>
            {active && (
              <div className="w-56 rotate-1 rounded-md border border-ink/30 bg-sheet p-3 shadow-xl">
                <CardBody app={active} />
              </div>
            )}
          </DragOverlay>
        </DndContext>
      )}

      {dialog && (
        <ApplicationDialog
          application={dialog.app}
          initialStatus={dialog.status}
          onClose={() => setDialog(null)}
        />
      )}
    </>
  );
}
