"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { useAuth } from "@/features/auth/auth-provider";

const nav = [
  { href: "/", label: "Dashboard" },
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

  useEffect(() => {
    if (user && authPage) router.replace("/");
    else if (!user && (status === "unauthenticated" || status === "error") && !authPage) {
      router.replace("/login");
    }
  }, [authPage, router, status, user]);

  if (status === "loading") {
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
  if (!user && !authPage) {
    return (
      <div className="p-8 text-center text-sm text-slate-600">
        Sign in is required. <Link className="font-medium underline" href="/login">Continue to sign in</Link>
      </div>
    );
  }
  if (user && authPage) {
    return <div className="p-8 text-center text-sm text-slate-600">Redirecting to your workspace…</div>;
  }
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
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white md:hidden">
        <div className="flex items-center justify-between gap-3 px-4 py-3">
          <div className="min-w-0">
            <div className="text-lg font-semibold tracking-tight">AppAnalytics</div>
            <div className="truncate text-xs text-slate-500">{user?.email}</div>
          </div>
          <Button className="shrink-0" onClick={() => void onLogout()}>Sign out</Button>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3">
          {nav.map((item) => {
            const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`shrink-0 rounded-lg px-3 py-2 text-sm ${
                  active ? "bg-slate-900 text-white" : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>
      <div className="min-h-screen">
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 shrink-0 flex-col border-r border-slate-200 bg-white md:flex">
          <div className="shrink-0 border-b border-slate-200 px-5 py-5">
            <div className="text-lg font-semibold tracking-tight">AppAnalytics</div>
          </div>
          <nav className="min-h-0 flex-1 overflow-y-auto p-3">
            {nav.map((item) => {
              const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`mb-1 block rounded-lg px-3 py-2 text-sm ${
                    active ? "bg-slate-900 text-white" : "text-slate-700 hover:bg-slate-100"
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
        <main className="min-w-0 p-4 sm:p-6 md:ml-60">
          {logoutError ? <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">{logoutError}</div> : null}
          {children}
        </main>
      </div>
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title}</h1>
        {subtitle ? <p className="mt-1 text-sm text-slate-600">{subtitle}</p> : null}
      </div>
      {actions ? <div className="flex gap-2">{actions}</div> : null}
    </div>
  );
}

export function Card({ title, children, className = "" }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl border border-slate-200 bg-white shadow-sm ${className}`}>
      {title ? <div className="border-b border-slate-200 px-4 py-3 text-sm font-medium text-slate-800">{title}</div> : null}
      <div className="p-4">{children}</div>
    </section>
  );
}

export function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</div>
      <div className="mt-2 text-2xl font-semibold text-slate-900">{value}</div>
    </div>
  );
}

export function Button(props: React.ButtonHTMLAttributes<HTMLButtonElement> & { tone?: "primary" | "secondary" | "danger" }) {
  const { tone = "secondary", className = "", ...rest } = props;
  const tones = {
    primary: "bg-slate-900 text-white hover:bg-slate-800 border-slate-900",
    secondary: "bg-white text-slate-800 hover:bg-slate-50 border-slate-300",
    danger: "bg-red-600 text-white hover:bg-red-500 border-red-600",
  } as const;
  return (
    <button
      {...rest}
      className={`inline-flex items-center rounded-lg border px-3 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50 ${tones[tone]} ${className}`}
    />
  );
}

export function Toast({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div
      role="alert"
      aria-live="assertive"
      className="fixed right-4 top-4 z-50 flex max-w-xl items-center gap-4 rounded-xl border border-red-200 bg-white p-4 text-sm text-red-800 shadow-lg"
    >
      <p>{message}</p>
      <Button className="shrink-0" onClick={onRetry}>Retry</Button>
    </div>
  );
}

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500 ${props.className ?? ""}`} />;
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500 ${props.className ?? ""}`} />;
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
  return <div className="rounded-lg border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-500">{children}</div>;
}

export function ErrorBox({ message }: { message: string }) {
  return <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{message}</div>;
}
