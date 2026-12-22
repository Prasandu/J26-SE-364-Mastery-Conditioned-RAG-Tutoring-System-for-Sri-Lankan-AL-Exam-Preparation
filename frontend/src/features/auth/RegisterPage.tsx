import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { ApiError } from "@/api/client";
import { Button } from "@/components/Button";
import { ErrorBox } from "@/components/ErrorBox";
import { useAuth } from "@/hooks/useAuth";

import { AuthShell } from "./AuthShell";
import { FIELD, FIELD_LABEL } from "./fieldStyle";

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [confirmSent, setConfirmSent] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setProblem(null);
    try {
      if ((await register(email, name, password)) === "confirm-email") {
        setConfirmSent(true);
        setBusy(false);
        return;
      }
      navigate("/", { replace: true });
    } catch (cause) {
      setProblem(cause instanceof ApiError ? cause.message : String(cause));
      setBusy(false);
    }
  }

  if (confirmSent) {
    return (
      <AuthShell>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
          Check your email
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          We sent a confirmation link to <span className="font-medium">{email}</span>. Open it, then
          sign in - the same account works for the lab, papers, study plan and tutor.
        </p>
        <p className="mt-5 text-center text-sm">
          <Link to="/login" className="font-medium text-brand-600 hover:underline">
            Go to sign in
          </Link>
        </p>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <h1 className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
        Create your account
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        Every new account is a student account - a teacher can give you a different role later.
      </p>

      <form onSubmit={submit} className="mt-5 space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="register-name" className={FIELD_LABEL}>
            Your name
          </label>
          <input
            id="register-name"
            required
            maxLength={100}
            value={name}
            onChange={(event) => setName(event.target.value)}
            className={FIELD}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="register-email" className={FIELD_LABEL}>
            Email
          </label>
          <input
            id="register-email"
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={FIELD}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="register-password" className={FIELD_LABEL}>
            Password
          </label>
          <input
            id="register-password"
            type="password"
            required
            minLength={8}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className={FIELD}
          />
          <p className="text-xs text-slate-400">At least 8 characters.</p>
        </div>

        <Button type="submit" size="lg" disabled={busy} className="w-full">
          {busy ? "Creating your account..." : "Create account"}
        </Button>

        {problem && <ErrorBox message={problem} />}
      </form>

      <p className="mt-5 text-center text-sm text-slate-500">
        Already have an account?{" "}
        <Link to="/login" className="font-medium text-brand-600 hover:underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
