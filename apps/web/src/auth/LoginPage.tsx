import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { Button, Field, FormError } from "../components/ui";
import { ApiError } from "../lib/api";
import { AuthLayout } from "./AuthLayout";
import { useAuth } from "./AuthContext";

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState<ApiError | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    try {
      await login(String(form.get("email")), String(form.get("password")));
      const from = (location.state as { from?: string } | null)?.from ?? "/";
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err : new ApiError(0, "Something went wrong. Try again."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout>
      <h1 className="font-display text-4xl font-semibold">Sign in</h1>
      <p className="mt-1 text-ink-soft">Pick up where you left off.</p>

      <form onSubmit={handleSubmit} className="mt-8 grid gap-4" noValidate>
        <FormError message={error && !Object.keys(error.fieldErrors).length ? error.message : undefined} />
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
          error={error?.fieldErrors.email?.[0]}
        />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          error={error?.fieldErrors.password?.[0]}
        />
        <Button type="submit" busy={busy} className="mt-2">
          {busy ? "Signing in…" : "Sign in"}
        </Button>
      </form>

      <p className="mt-6 text-sm text-ink-soft">
        New here?{" "}
        <Link to="/register" className="font-semibold text-stamp underline-offset-4 hover:underline">
          Create an account
        </Link>
      </p>
    </AuthLayout>
  );
}
