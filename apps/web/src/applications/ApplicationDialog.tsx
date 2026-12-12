import { useState, type FormEvent } from "react";
import { Modal } from "../components/Modal";
import { Button, Field, FormError, SelectField, TextareaField } from "../components/ui";
import { ApiError } from "../lib/api";
import { toDateInput } from "../lib/format";
import {
  useChangeStatus,
  useCreateApplication,
  useDeleteApplication,
  useUpdateApplication,
} from "../lib/queries";
import { EMPLOYMENT_TYPE_LABELS, STAGES, WORK_MODE_LABELS } from "../lib/stages";
import type {
  Application,
  ApplicationInput,
  ApplicationStatus,
  EmploymentType,
  WorkMode,
} from "../lib/types";

type Props = {
  /** Edit this application; omit to add a new one */
  application?: Application;
  /** Stage preselected when adding from a board column */
  initialStatus?: ApplicationStatus;
  onClose: () => void;
};

const toOptions = (labels: Record<string, string>) =>
  Object.entries(labels).map(([value, label]) => ({ value, label }));

export function ApplicationDialog({ application, initialStatus = "APPLIED", onClose }: Props) {
  const isEdit = Boolean(application);
  const create = useCreateApplication();
  const update = useUpdateApplication();
  const changeStatus = useChangeStatus();
  const remove = useDeleteApplication();
  const [error, setError] = useState<ApiError | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const busy = create.isPending || update.isPending || changeStatus.isPending;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    // Empty optional fields: omitted when adding, cleared (null) when editing
    const optional = (name: string) => {
      const value = String(form.get(name) ?? "").trim();
      return value === "" ? (isEdit ? null : undefined) : value;
    };

    const input: ApplicationInput = {
      company: String(form.get("company") ?? "").trim(),
      position: String(form.get("position") ?? "").trim(),
      workMode: form.get("workMode") as WorkMode,
      employmentType: form.get("employmentType") as EmploymentType,
      location: optional("location"),
      source: optional("source"),
      jobUrl: optional("jobUrl"),
      appliedAt: optional("appliedAt"),
      deadline: optional("deadline"),
      notes: optional("notes"),
    };
    const status = form.get("status") as ApplicationStatus;

    setError(null);
    try {
      if (application) {
        await update.mutateAsync({ id: application.id, input });
        if (status !== application.status) {
          await changeStatus.mutateAsync({ id: application.id, status });
        }
      } else {
        await create.mutateAsync({ ...input, status });
      }
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err : new ApiError(0, "Could not save. Try again."));
    }
  }

  async function handleDelete() {
    if (!application) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    try {
      await remove.mutateAsync(application.id);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err : new ApiError(0, "Could not delete. Try again."));
    }
  }

  const fieldError = (name: string) => error?.fieldErrors[name]?.[0];
  const generalError = error && !Object.keys(error.fieldErrors).length ? error.message : undefined;

  return (
    <Modal title={isEdit ? "Edit application" : "Add application"} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
        {generalError && (
          <div className="sm:col-span-2">
            <FormError message={generalError} />
          </div>
        )}
        <Field
          label="Company"
          name="company"
          required
          defaultValue={application?.company}
          error={fieldError("company")}
        />
        <Field
          label="Position"
          name="position"
          required
          defaultValue={application?.position}
          error={fieldError("position")}
        />
        <SelectField
          label="Stage"
          name="status"
          defaultValue={application?.status ?? initialStatus}
          options={STAGES.map((s) => ({ value: s.value, label: s.label }))}
        />
        <SelectField
          label="Type"
          name="employmentType"
          defaultValue={application?.employmentType ?? "INTERNSHIP"}
          options={toOptions(EMPLOYMENT_TYPE_LABELS)}
        />
        <Field
          label="Location"
          name="location"
          placeholder="Jakarta"
          defaultValue={application?.location ?? ""}
          error={fieldError("location")}
        />
        <SelectField
          label="Work mode"
          name="workMode"
          defaultValue={application?.workMode ?? "ONSITE"}
          options={toOptions(WORK_MODE_LABELS)}
        />
        <Field
          label="Applied on"
          name="appliedAt"
          type="date"
          defaultValue={toDateInput(application?.appliedAt ?? null)}
          error={fieldError("appliedAt")}
        />
        <Field
          label="Deadline"
          name="deadline"
          type="date"
          defaultValue={toDateInput(application?.deadline ?? null)}
          error={fieldError("deadline")}
          hint="Next date to act on: test, interview, document."
        />
        <Field
          label="Found via"
          name="source"
          placeholder="LinkedIn, Kalibrr, referral…"
          defaultValue={application?.source ?? ""}
          error={fieldError("source")}
        />
        <Field
          label="Job posting link"
          name="jobUrl"
          type="url"
          placeholder="https://"
          defaultValue={application?.jobUrl ?? ""}
          error={fieldError("jobUrl")}
        />
        <TextareaField
          label="Notes"
          name="notes"
          defaultValue={application?.notes ?? ""}
          error={fieldError("notes")}
          className="sm:col-span-2"
        />

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 sm:col-span-2">
          {isEdit ? (
            <Button type="button" variant="danger" onClick={handleDelete} busy={remove.isPending}>
              {confirmDelete ? "Click again to delete" : "Delete"}
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button type="button" variant="quiet" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" busy={busy}>
              {isEdit ? "Save changes" : "Add application"}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
