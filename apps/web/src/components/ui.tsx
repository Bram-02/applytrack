import clsx from "clsx";
import {
  forwardRef,
  useId,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "quiet" | "danger";
  busy?: boolean;
};

export function Button({ variant = "primary", busy, disabled, className, children, ...props }: ButtonProps) {
  return (
    <button
      {...props}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={clsx(
        "inline-flex items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60",
        variant === "primary" && "bg-stamp text-white hover:bg-stamp-deep",
        variant === "quiet" && "text-ink-soft hover:bg-ink/5 hover:text-ink",
        variant === "danger" && "text-danger hover:bg-danger/10",
        className,
      )}
    >
      {children}
    </button>
  );
}

type FieldProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  error?: string;
  hint?: ReactNode;
};

/** Labelled input with an error message wired to aria-describedby. */
export const Field = forwardRef<HTMLInputElement, FieldProps>(function Field(
  { label, error, hint, className, id, ...props },
  ref,
) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const messageId = `${inputId}-message`;

  return (
    <div className={clsx("grid content-start gap-1.5", className)}>
      <label htmlFor={inputId} className="text-sm font-medium">
        {label}
      </label>
      <input
        ref={ref}
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || hint ? messageId : undefined}
        className={clsx(
          "rounded-md border bg-sheet px-3 py-2 text-[0.95rem] outline-none transition-colors placeholder:text-ink-soft/60",
          "focus:border-stamp focus:ring-2 focus:ring-stamp/20",
          error ? "border-danger" : "border-line",
        )}
        {...props}
      />
      {(error || hint) && (
        <p id={messageId} className={clsx("text-sm", error ? "text-danger" : "text-ink-soft")}>
          {error ?? hint}
        </p>
      )}
    </div>
  );
});

export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="rounded-md border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger">
      {message}
    </p>
  );
}

const controlClass = (error?: string) =>
  clsx(
    "w-full rounded-md border bg-sheet px-3 py-2 text-[0.95rem] outline-none transition-colors",
    "focus:border-stamp focus:ring-2 focus:ring-stamp/20",
    error ? "border-danger" : "border-line",
  );

type SelectFieldProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  options: { value: string; label: string }[];
  error?: string;
};

export function SelectField({ label, options, error, className, id, ...props }: SelectFieldProps) {
  const autoId = useId();
  const selectId = id ?? autoId;
  return (
    <div className={clsx("grid content-start gap-1.5", className)}>
      <label htmlFor={selectId} className="text-sm font-medium">
        {label}
      </label>
      <select
        id={selectId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${selectId}-message` : undefined}
        className={controlClass(error)}
        {...props}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error && (
        <p id={`${selectId}-message`} className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

type TextareaFieldProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string;
  error?: string;
};

export function TextareaField({ label, error, className, id, ...props }: TextareaFieldProps) {
  const autoId = useId();
  const areaId = id ?? autoId;
  return (
    <div className={clsx("grid content-start gap-1.5", className)}>
      <label htmlFor={areaId} className="text-sm font-medium">
        {label}
      </label>
      <textarea
        id={areaId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${areaId}-message` : undefined}
        className={clsx(controlClass(error), "min-h-24 resize-y")}
        {...props}
      />
      {error && (
        <p id={`${areaId}-message`} className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
