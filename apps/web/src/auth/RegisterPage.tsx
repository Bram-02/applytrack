import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { Button, Field, FormError } from "../components/ui";
import { ApiError } from "../lib/api";
import { AuthLayout } from "./AuthLayout";
import { useAuth } from "./AuthContext";

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    try {
      await register(
        String(form.get("name")),
        String(form.get("email")),
        String(form.get("password")),
      );
      navigate("/", { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err : new ApiError(0, "Something went wrong. Try again."));
    } finally {
      setBusy(false);
    }
  }

  const fieldError = (name: string) => error?.fieldErrors[name]?.[0];

  return (
    <AuthLayout>
      <h1 className="font-display text-4xl font-semibold">Create your account</h1>
      <p className="mt-1 text-ink-soft">Start with the applications you have already sent.</p>

      <form onSubmit={handleSubmit} className="mt-8 grid gap-4" noValidate>
        <FormError message={error && !Object.keys(error.fieldErrors).length ? error.message : undefined} />
        <Field label="Name" name="name" autoComplete="name" required error={fieldError("name")} />
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
          error={fieldError("email")}
        />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          hint="At least 8 characters."
          error={fieldError("password")}
        />
        <Button type="submit" busy={busy} className="mt-2">
          {busy ? "Creating account…" : "Create account"}
        </Button>
      </form>

      <p className="mt-6 text-sm text-ink-soft">
        Already have an account?{" "}
        <Link to="/login" className="font-semibold text-stamp underline-offset-4 hover:underline">
          Sign in
        </Link>
      </p>
    </AuthLayout>
  );
}
