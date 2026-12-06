"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button, Card, Input, Toast } from "@/components/ui";
import { ApiRequestError } from "@/lib/api";
import { useAuth } from "./auth-provider";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const { login, register } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [toastError, setToastError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const isRegister = mode === "register";

  async function authenticate() {
    setBusy(true);
    setError(null);
    setToastError(null);
    try {
      if (isRegister) await register(email, password);
      else await login(email, password);
      router.replace("/dashboard");
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Authentication failed";
      if (cause instanceof ApiRequestError && (cause.status === 0 || cause.status >= 500)) {
        setToastError(message);
      } else {
        setError(message);
      }
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void authenticate();
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      {toastError ? <Toast message={toastError} onRetry={() => void authenticate()} /> : null}
      <Card className="w-full max-w-md" title={isRegister ? "Create your account" : "Sign in"}>
        <form className="space-y-4" onSubmit={(event) => void submit(event)}>
          <div>
            <label htmlFor="email" className="mb-1 block text-sm font-medium text-slate-700">Email</label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              required
              maxLength={320}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>
          <div>
            <label htmlFor="password" className="mb-1 block text-sm font-medium text-slate-700">Password</label>
            <Input
              id="password"
              type="password"
              autoComplete={isRegister ? "new-password" : "current-password"}
              required
              minLength={12}
              maxLength={128}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            {isRegister ? <p className="mt-1 text-xs text-slate-500">Use at least 12 characters.</p> : null}
          </div>
          {error ? <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</div> : null}
          <Button type="submit" tone="primary" disabled={busy} className="w-full justify-center">
            {busy ? "Please wait…" : isRegister ? "Create account" : "Sign in"}
          </Button>
        </form>
        <p className="mt-4 text-center text-sm text-slate-600">
          {isRegister ? "Already have an account?" : "Need an account?"}{" "}
          <Link className="font-medium text-slate-900 underline" href={isRegister ? "/login" : "/register"}>
            {isRegister ? "Sign in" : "Register"}
          </Link>
        </p>
      </Card>
    </main>
  );
}
