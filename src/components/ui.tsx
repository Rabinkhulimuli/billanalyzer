"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useAuth } from "@/features/auth/auth-provider";

const nav = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/uploads", label: "Uploads" },
  { href: "/documents", label: "Documents" },
  { href: "/duplicates", label: "Duplicates" },
  { href: "/items", label: "Items" },
  { href: "/reports", label: "Reports" },
];

export function Shell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, status, error, refresh, logout } = useAuth();
  const [logoutError, setLogoutError] = useState<string | null>(null);
  const authPage = pathname === "/login" || pathname === "/register";
  const publicLanding = pathname === "/";

  useEffect(() => {
    if (user && authPage) router.replace("/dashboard");
    else if (!user && (status === "unauthenticated" || status === "error") && !authPage && !publicLanding) {
      router.replace("/login");
    }
  }, [authPage, publicLanding, router, status, user]);

  if (status === "loading") {
    if (publicLanding) return <>{children}</>;
    if (authPage && error) {
      return (
        <>
          {children}
          <Toast message={error} onRetry={() => void refresh()} />
        </>
      );
    }
    return <div className="p-8 text-center text-sm text-slate-600">Checking your session…</div>;
  }
  if (status === "error") {
    if (publicLanding) {
      return (
        <>
          {children}
          <Toast message={error ?? "The server is temporarily unavailable. Please try again."} onRetry={() => void refresh()} />
        </>
      );
    }
    if (authPage) {
      return (
        <>
          {children}
          <Toast message={error ?? "The server is temporarily unavailable. Please try again."} onRetry={() => void refresh()} />
        </>
      );
    }
    return (
      <div className="min-h-screen bg-slate-50">
        <p className="p-8 text-center text-sm text-slate-600">Redirecting to sign in…</p>
      </div>
    );
  }
  if (!user && !authPage && !publicLanding) {
    return (
      <div className="p-8 text-center text-sm text-slate-600">
        Sign in is required. <Link className="font-medium underline" href="/login">Continue to sign in</Link>
      </div>
    );
  }
  if (user && authPage) {
    return <div className="p-8 text-center text-sm text-slate-600">Redirecting to your workspace…</div>;
  }
  if (publicLanding) return <>{children}</>;
  if (authPage) return <>{children}</>;

  async function onLogout() {
    setLogoutError(null);
    try {
      await logout();
      router.replace("/login");
    } catch (cause) {
      setLogoutError(cause instanceof Error ? cause.message : "Could not sign out");
    }
  }

  return (
    <div className="min-h-screen text-slate-900">
      <header className="border-b border-slate-200/80 bg-white/90 shadow-sm backdrop-blur-xl md:hidden">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <Link href="/" aria-label="AppAnalytics home" className="flex items-center gap-2 text-lg font-bold tracking-tight"><span className="grid h-8 w-8 place-items-center rounded-xl bg-indigo-600 text-xs text-white shadow-sm shadow-indigo-200">A</span>AppAnalytics</Link>
            <div className="truncate text-xs text-slate-500">{user?.email}</div>
          </div>
          <Button className="shrink-0" onClick={() => void onLogout()}>Sign out</Button>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3">
          {nav.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`shrink-0 rounded-lg px-3 py-2 text-sm ${
                  active ? "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-100" : "text-slate-600 hover:bg-slate-50"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>
      <div className="min-h-screen">
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 shrink-0 flex-col border-r border-slate-200/80 bg-white/90 shadow-[8px_0_30px_-30px_rgba(15,23,42,.45)] backdrop-blur-xl md:flex">
          <div className="shrink-0 border-b border-slate-100 px-5 py-5">
            <Link href="/" aria-label="AppAnalytics home" className="flex items-center gap-2 text-lg font-bold tracking-tight"><span className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-600 text-sm text-white shadow-sm shadow-indigo-200">A</span>AppAnalytics</Link>
            <div className="ml-11 mt-0.5 text-[10px] font-semibold uppercase tracking-[.18em] text-slate-400">Finance workspace</div>
          </div>
          <nav className="min-h-0 flex-1 overflow-y-auto p-3">
            {nav.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                className={`mb-1 block rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all duration-200 ${
                  active ? "bg-indigo-50 text-indigo-700 shadow-sm ring-1 ring-indigo-100" : "text-slate-600 hover:translate-x-0.5 hover:bg-slate-50 hover:text-slate-950"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="mt-auto shrink-0 border-t border-slate-200 p-4">
            <div className="mb-2 break-all text-xs text-slate-500">{user?.email}</div>
            <Button className="w-full justify-center" onClick={() => void onLogout()}>Sign out</Button>
          </div>
        </aside>
        <main className="min-w-0 p-4 sm:p-7 lg:p-9 md:ml-64">
          {logoutError ? <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{logoutError}</div> : null}
          {children}
        </main>
      </div>
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-7 flex flex-wrap items-start justify-between gap-4">
      <div>
        <div className="mb-2 h-1 w-10 rounded-full bg-gradient-to-r from-indigo-500 to-emerald-400" />
        <h1 className="text-3xl font-bold tracking-[-.035em] text-slate-950">{title}</h1>
        {subtitle ? <p className="mt-1.5 max-w-3xl text-sm leading-6 text-slate-600">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex gap-2">{actions}</div> : null}
    </div>
  );
}

export function Card({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl border border-slate-200/80 bg-white/95 shadow-[0_8px_28px_-20px_rgba(15,23,42,.32)] transition-shadow duration-300 hover:shadow-[0_12px_38px_-22px_rgba(15,23,42,.35)] ${className}`}>
      {title ? <div className="border-b border-slate-100 px-5 py-4 text-sm font-semibold tracking-tight text-slate-800">{title}</div> : null}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_8px_28px_-20px_rgba(15,23,42,.32)] transition duration-300 hover:-translate-y-0.5 hover:shadow-lg">
      <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</div>
      <div className="mt-2 text-2xl font-semibold text-slate-900">{value}</div>
    </div>
  );
}

export function Button(props: React.ButtonHTMLAttributes<HTMLButtonElement> & { tone?: "primary" | "secondary" | "danger" }) {
  const { tone = "secondary", className = "", ...rest } = props;
  const tones = {
      primary: "bg-indigo-600 text-white hover:bg-indigo-500 border-indigo-600 shadow-sm shadow-indigo-200/70",
      secondary: "bg-white text-slate-800 hover:bg-slate-50 border-slate-200",
      danger: "bg-rose-600 text-white hover:bg-rose-500 border-rose-600",
  } as const;
  return (
    <button
      {...rest}
      className={`inline-flex items-center justify-center rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition duration-200 hover:-translate-y-px active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 ${tones[tone]} ${className}`}
    />
  );
}

export function Toast({ message, onRetry }: { message: string; onRetry: () => void }) {
  return <ToastContent key={message} message={message} onRetry={onRetry} />;
}

function ToastContent({ message, onRetry }: { message: string; onRetry: () => void }) {
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const timeout = window.setTimeout(() => setCollapsed(true), 1500);
    return () => window.clearTimeout(timeout);
  }, []);

  if (collapsed) {
    return (
      <button
        type="button"
        aria-label={`Open error details: ${message}`}
        title="Open error details"
        onClick={() => setCollapsed(false)}
        className="fixed right-4 top-4 z-50 grid h-11 w-11 place-items-center rounded-full border border-red-300 bg-red-600 text-lg font-bold text-white shadow-lg transition hover:scale-105 hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
      >
        !
      </button>
    );
  }

  return (
    <div
      role="alert"
      aria-live="assertive"
      className="fixed right-4 top-4 z-50 flex max-w-xl items-center gap-3 rounded-xl border border-red-200 bg-white p-4 text-sm text-red-800 shadow-lg"
    >
      <p className="min-w-0 flex-1">{message}</p>
      <Button className="shrink-0" onClick={onRetry}>Retry</Button>
      <button
        type="button"
        aria-label="Collapse error details"
        onClick={() => setCollapsed(true)}
        className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-lg text-red-700 transition hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
      >
        −
      </button>
    </div>
  );
}

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none transition-colors placeholder:text-slate-400 focus-visible:border-indigo-500 focus-visible:ring-2 focus-visible:ring-indigo-500/20 disabled:cursor-not-allowed disabled:opacity-50 ${props.className ?? ""}`} />;
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm outline-none transition-colors focus-visible:border-indigo-500 focus-visible:ring-2 focus-visible:ring-indigo-500/20 disabled:cursor-not-allowed disabled:opacity-50 ${props.className ?? ""}`} />;
}

export function Field({ label, htmlFor, children, className = "" }: { label: string; htmlFor?: string; children: ReactNode; className?: string }) {
  return <div className={`grid gap-2 ${className}`}>
    <label htmlFor={htmlFor} className="text-sm font-medium leading-none text-slate-700">{label}</label>
    {children}
  </div>;
}

export function Badge({ children, tone = "slate" }: { children: ReactNode; tone?: "slate" | "green" | "amber" | "red" | "blue" }) {
  const tones = {
    slate: "bg-slate-100 text-slate-700",
    green: "bg-emerald-100 text-emerald-800",
    amber: "bg-amber-100 text-amber-800",
    red: "bg-red-100 text-red-800",
    blue: "bg-blue-100 text-blue-800",
  } as const;
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}

export function statusTone(status: string): "slate" | "green" | "amber" | "red" | "blue" {
  const s = status.toLowerCase();
  if (["done", "applied", "confirmed", "active", "unique"].includes(s)) return "green";
  if (["processing", "queued", "pending", "uploaded", "possible_duplicate", "needs_review"].includes(s)) return "amber";
  if (["failed", "dead", "rejected"].includes(s)) return "red";
  if (["merged", "duplicate", "dismissed", "undone"].includes(s)) return "blue";
  return "slate";
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/50 px-4 py-10 text-center text-sm text-slate-500">{children}</div>;
}

export function ErrorBox({ message }: { message: string }) {
  return <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{message}</div>;
}
