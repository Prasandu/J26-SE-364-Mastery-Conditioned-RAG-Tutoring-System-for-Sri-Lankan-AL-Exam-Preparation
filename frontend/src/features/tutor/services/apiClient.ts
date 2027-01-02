import { readAccessToken } from "@/auth/supabase";

import { API_BASE_URL } from "./config";

/**
 * fetch wrapper that attaches the shared Supabase session's access token as a
 * Bearer Authorization header. Used by every API call that carries a student_id,
 * since the support service verifies the caller matches it (app.auth.require_self)
 * instead of trusting the client's value.
 */
export async function authFetch(url: string, options: RequestInit = {}): Promise<Response> {
  const token = await readAccessToken();

  const headers = new Headers(options.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);

  return fetch(url, { ...options, headers });
}

async function problemText(res: Response): Promise<string> {
  if (res.status === 401) return "Your sign-in has ended. Please sign in again. (401)";
  if (res.status === 429) {
    return "You have reached the limit for now. Wait a minute and try again, or come back tomorrow.";
  }
  const body: { detail?: unknown } | null = await res.json().catch(() => null);
  return typeof body?.detail === "string" ? body.detail : "Something went wrong. Please try again.";
}

/** Call the tutor service. Its errors are worded for the student. */
export async function request(path: string, options: RequestInit = {}): Promise<Response> {
  let res: Response;
  try {
    res = await authFetch(`${API_BASE_URL}${path}`, options);
  } catch {
    throw new Error("The tutor could not be reached. Check your connection and try again.");
  }
  if (!res.ok) throw new Error(await problemText(res));
  return res;
}

export async function requestJson<T>(path: string, options: RequestInit = {}): Promise<T> {
  return (await request(path, options)).json();
}

/** The options of a request that sends this data. Fields that are undefined are left out. */
export function postJson(data: unknown): RequestInit {
  return {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  };
}
