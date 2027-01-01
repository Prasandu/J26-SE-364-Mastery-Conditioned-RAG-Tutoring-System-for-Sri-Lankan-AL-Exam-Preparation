import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { startAttempt } from "@/api/attempts";
import { ApiError } from "@/api/client";
import { Button } from "@/components/Button";
import { buttonClass } from "@/components/buttonStyle";
import { ErrorBox } from "@/components/ErrorBox";
import { useAuth } from "@/hooks/useAuth";

/** Starts the attempt as the signed-in student, or asks them to sign in first. */
export function StartAttempt({ paperId }: { readonly paperId: number }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  if (!user) {
    return (
      <Link
        to={`/login?next=${encodeURIComponent(`/papers/${paperId}`)}`}
        className={`${buttonClass()} w-full`}
      >
        Sign in to start this attempt
      </Link>
    );
  }

  async function start() {
    setStarting(true);
    setError(null);
    try {
      const attempt = await startAttempt(paperId);
      navigate(`/attempts/${attempt.id}`);
    } catch (cause) {
      setError(cause instanceof ApiError ? cause.message : String(cause));
      setStarting(false);
    }
  }

  return (
    <div className="space-y-3">
      <Button onClick={() => void start()} disabled={starting} className="w-full">
        {starting ? "Starting..." : "Start this attempt"}
      </Button>
      {error && <ErrorBox message={error} />}
    </div>
  );
}
