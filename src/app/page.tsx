import Link from "next/link";

const features = [
  {
    number: "01",
    title: "Every item, in focus",
    description: "Turn receipt line items into a searchable view of what you buy and where your money goes.",
    icon: "items" as const,
  },
  {
    number: "02",
    title: "Less duplicate busywork",
    description: "Review possible duplicate uploads and transactions before they muddy your records.",
    icon: "duplicates" as const,
  },
  {
    number: "03",
    title: "Reports that make sense",
    description: "Explore spend by item, time period, or source document, with currencies kept clear.",
    icon: "reports" as const,
  },
];

export default function LandingPage() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#f7f8fc] text-slate-950">
      <header className="relative z-10 mx-auto flex max-w-7xl items-center justify-between px-5 py-5 sm:px-8 lg:px-12">
        <Link href="/" className="flex items-center gap-2.5" aria-label="AppAnalytics home">
          <BrandMark />
          <span className="text-[17px] font-bold tracking-[-.04em]">AppAnalytics</span>
        </Link>
        <nav className="hidden items-center gap-8 text-sm font-medium text-slate-600 md:flex" aria-label="Main navigation">
          <a className="transition hover:text-slate-950" href="#features">Features</a>
          <a className="transition hover:text-slate-950" href="#how-it-works">How it works</a>
        </nav>
        <div className="flex items-center gap-2 sm:gap-3">
          <Link className="rounded-full px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-white sm:px-4" href="/login">Sign in</Link>
          <Link className="rounded-full bg-slate-950 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-slate-950/10 transition hover:-translate-y-0.5 hover:bg-indigo-700 sm:px-5" href="/register">
            Get started <span aria-hidden="true" className="ml-1">↗</span>
          </Link>
        </div>
      </header>

      <section className="relative mx-auto grid max-w-7xl items-center gap-14 px-5 pb-20 pt-10 sm:px-8 sm:pb-28 sm:pt-16 lg:grid-cols-[.94fr_1.06fr] lg:gap-10 lg:px-12 lg:pb-32 lg:pt-20">
        <div aria-hidden="true" className="landing-orb pointer-events-none absolute -right-36 -top-20 h-[30rem] w-[30rem] rounded-full bg-indigo-300/25 blur-[100px]" />
        <div className="landing-fade-up relative z-10">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-indigo-100 bg-white/80 px-3.5 py-2 text-[11px] font-bold uppercase tracking-[.13em] text-indigo-700 shadow-sm shadow-indigo-950/[.03]">
            <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" /><span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" /></span>
            A clearer view of your spending
          </div>
          <h1 className="max-w-2xl text-[2.9rem] font-semibold leading-[1.04] tracking-[-.065em] text-slate-950 sm:text-6xl lg:text-[4.35rem]">
            Your receipts.
            <br />
            <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-500 bg-clip-text text-transparent">Understood.</span>
          </h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-slate-600 sm:text-lg sm:leading-8">
            Bring receipts and expense records into one thoughtful workspace. Find the details, understand item-level spend, and keep your books easier to review.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/register" className="group inline-flex items-center gap-3 rounded-full bg-indigo-600 px-6 py-3.5 text-sm font-semibold text-white shadow-xl shadow-indigo-600/20 transition duration-300 hover:-translate-y-1 hover:bg-indigo-500">
              Create your workspace
              <span className="transition-transform group-hover:translate-x-1" aria-hidden="true">→</span>
            </Link>
            <a href="#features" className="inline-flex items-center gap-2 rounded-full px-5 py-3.5 text-sm font-semibold text-slate-700 transition hover:bg-white">
              Explore features <span aria-hidden="true">↓</span>
            </a>
          </div>
          <div className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-slate-500">
            <span className="inline-flex items-center gap-1.5"><CheckIcon /> Receipt organization</span>
            <span className="inline-flex items-center gap-1.5"><CheckIcon /> Duplicate review</span>
            <span className="inline-flex items-center gap-1.5"><CheckIcon /> Item spend reports</span>
          </div>
        </div>

        <div className="landing-fade-up landing-delay-2 relative z-10 lg:pl-3">
          <div aria-hidden="true" className="landing-float absolute -right-4 -top-10 z-20 hidden rounded-2xl border border-white/80 bg-white/90 p-3.5 shadow-xl shadow-slate-900/10 backdrop-blur sm:block">
            <div className="flex items-center gap-3">
              <div className="grid h-9 w-9 place-items-center rounded-xl bg-emerald-50 text-emerald-600"><CheckIcon /></div>
              <div><div className="text-[11px] font-semibold text-slate-400">DOCUMENT STATUS</div><div className="mt-0.5 text-sm font-semibold text-slate-800">Ready to review</div></div>
            </div>
          </div>
          <div className="landing-preview relative rounded-[1.7rem] border border-white/80 bg-white/80 p-2.5 shadow-[0_35px_100px_-35px_rgba(54,48,116,.38)] backdrop-blur-xl sm:rounded-[2rem] sm:p-3.5">
            <div className="overflow-hidden rounded-[1.25rem] border border-slate-200/80 bg-white sm:rounded-[1.5rem]">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5 sm:px-6 sm:py-4">
                <div className="flex items-center gap-2.5">
                  <BrandMark small />
                  <div><div className="text-xs font-bold tracking-tight text-slate-900">Workspace overview</div><div className="mt-0.5 text-[10px] text-slate-400">Your records, at a glance</div></div>
                </div>
                <span className="rounded-full bg-slate-50 px-2.5 py-1 text-[10px] font-semibold text-slate-500">PREVIEW</span>
              </div>
              <div className="p-4 sm:p-6">
                <div className="mb-4 flex items-end justify-between">
                  <div><div className="text-xs font-medium text-slate-500">Tracked outflow</div><div className="mt-1 text-2xl font-bold tracking-[-.05em] text-slate-950 sm:text-3xl">$8,420<span className="text-slate-400">.68</span></div></div>
                  <div className="rounded-lg bg-indigo-50 px-2.5 py-1.5 text-[10px] font-semibold text-indigo-700">This month</div>
                </div>
                <SpendPreview />
                <div className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
                  <PreviewStat label="Documents" value="24" tint="indigo" />
                  <PreviewStat label="Items found" value="138" tint="emerald" />
                  <PreviewStat label="For review" value="03" tint="amber" />
                </div>
                <div className="mt-5 rounded-xl border border-slate-100 bg-slate-50/70 p-3 sm:p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <div className="text-xs font-semibold text-slate-800">Recent activity</div>
                    <span className="text-[10px] font-medium text-slate-400">VIEW ALL</span>
                  </div>
                  <div className="space-y-3">
                    <ActivityRow name="Grocery receipt" detail="12 items · Today" amount="$64.20" color="bg-violet-500" />
                    <ActivityRow name="Office supplies" detail="4 items · Yesterday" amount="$38.75" color="bg-emerald-500" />
                  </div>
                </div>
              </div>
            </div>
            <div className="pointer-events-none absolute -bottom-5 -left-7 -z-10 h-40 w-40 rounded-full bg-fuchsia-200/70 blur-3xl" />
          </div>
          <p className="mt-3 text-center text-[10px] font-medium tracking-wide text-slate-400">ILLUSTRATIVE WORKSPACE PREVIEW</p>
        </div>
      </section>

      <section id="features" className="scroll-mt-10 border-y border-slate-200/70 bg-white/80 py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="mx-auto max-w-2xl text-center">
            <div className="text-xs font-bold uppercase tracking-[.18em] text-indigo-600">Built for the details</div>
            <h2 className="mt-4 text-3xl font-semibold tracking-[-.05em] text-slate-950 sm:text-4xl">Clarity from the first upload.</h2>
            <p className="mt-4 text-sm leading-7 text-slate-600 sm:text-base">Keep the documents, line items, and review process connected—so the numbers are easier to trust and act on.</p>
          </div>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {features.map((feature) => (
              <article key={feature.number} className="group rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_10px_35px_-30px_rgba(15,23,42,.35)] transition duration-300 hover:-translate-y-1 hover:border-indigo-200 hover:shadow-xl hover:shadow-indigo-950/[.06] sm:p-7">
                <div className="flex items-start justify-between">
                  <div className="grid h-12 w-12 place-items-center rounded-2xl bg-indigo-50 text-indigo-700 transition group-hover:bg-indigo-600 group-hover:text-white"><FeatureIcon name={feature.icon} /></div>
                  <span className="font-mono text-xs font-medium text-slate-300">{feature.number}</span>
                </div>
                <h3 className="mt-7 text-lg font-semibold tracking-tight text-slate-900">{feature.title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{feature.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="scroll-mt-10 py-20 sm:py-24">
        <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-[.8fr_1.2fr] lg:items-center lg:px-12">
          <div>
            <div className="text-xs font-bold uppercase tracking-[.18em] text-indigo-600">A calmer workflow</div>
            <h2 className="mt-4 text-3xl font-semibold leading-tight tracking-[-.05em] text-slate-950 sm:text-4xl">From receipt to reliable overview.</h2>
            <p className="mt-4 max-w-md text-sm leading-7 text-slate-600 sm:text-base">Spend less time hunting through files. Keep each step clear, from the original document to the numbers in your reports.</p>
            <Link href="/register" className="mt-7 inline-flex items-center gap-2 text-sm font-semibold text-indigo-700 transition hover:gap-3">
              See your workspace <span aria-hidden="true">→</span>
            </Link>
          </div>
          <div className="space-y-3">
            <WorkflowStep number="01" title="Bring your documents together" description="Upload receipts and keep every source document connected to its details." />
            <WorkflowStep number="02" title="Review with confidence" description="Inspect extracted items and resolve potential duplicates in one place." />
            <WorkflowStep number="03" title="Understand the outflow" description="Use item, period, and ledger reports to see where spending adds up." />
          </div>
        </div>
      </section>

      <section className="px-5 pb-16 sm:px-8 sm:pb-20 lg:px-12">
        <div className="relative mx-auto max-w-7xl overflow-hidden rounded-[2rem] bg-slate-950 px-6 py-12 text-center sm:px-12 sm:py-16">
          <div aria-hidden="true" className="absolute -left-20 -top-32 h-72 w-72 rounded-full bg-indigo-600/40 blur-[90px]" />
          <div aria-hidden="true" className="absolute -bottom-40 -right-12 h-80 w-80 rounded-full bg-fuchsia-600/25 blur-[100px]" />
          <div className="relative">
            <div className="text-xs font-bold uppercase tracking-[.18em] text-indigo-300">Make every record easier to use</div>
            <h2 className="mx-auto mt-4 max-w-2xl text-3xl font-semibold tracking-[-.05em] text-white sm:text-4xl">A better picture starts with one upload.</h2>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-7 text-slate-300">Organize the paperwork. See the patterns. Keep your spending information close at hand.</p>
            <Link href="/register" className="mt-8 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3.5 text-sm font-semibold text-slate-950 shadow-lg transition hover:-translate-y-0.5 hover:bg-indigo-50">
              Get started <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200/70 bg-white/70">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-8 lg:px-12">
          <Link href="/" className="flex items-center gap-2 font-semibold text-slate-700"><BrandMark small /> AppAnalytics</Link>
          <span>Receipts, records, and spending clarity.</span>
          <div className="flex gap-4"><Link className="transition hover:text-slate-900" href="/login">Sign in</Link><Link className="transition hover:text-slate-900" href="/register">Create account</Link></div>
        </div>
      </footer>
    </main>
  );
}

function BrandMark({ small = false }: { small?: boolean }) {
  return (
    <span className={`grid shrink-0 place-items-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-600/20 ${small ? "h-7 w-7 rounded-lg" : "h-9 w-9"}`}>
      <svg viewBox="0 0 24 24" fill="none" className={small ? "h-4 w-4" : "h-5 w-5"} aria-hidden="true">
        <path d="M5 17.5 10 6l4 9 2.2-5 2.8 7.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

function CheckIcon() {
  return <svg viewBox="0 0 20 20" fill="none" className="h-4 w-4" aria-hidden="true"><path d="m5 10 3.2 3.2L15.5 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

function SpendPreview() {
  return (
    <div className="rounded-xl border border-slate-100 bg-gradient-to-b from-white to-slate-50/70 px-3 pt-4 sm:px-4">
      <div className="mb-3 flex items-center justify-between text-[10px]"><span className="font-semibold text-slate-600">Spending activity</span><span className="text-slate-400">Last 6 months</span></div>
      <div className="relative h-32">
        <div className="absolute inset-0 flex flex-col justify-between pb-5">
          {[0, 1, 2].map((line) => <div key={line} className="border-t border-dashed border-slate-200/80" />)}
        </div>
        <svg viewBox="0 0 520 120" preserveAspectRatio="none" className="relative h-full w-full overflow-visible" aria-label="Illustrative spending trend" role="img">
          <defs><linearGradient id="spend-area" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#6366f1" stopOpacity=".22" /><stop offset="1" stopColor="#6366f1" stopOpacity="0" /></linearGradient></defs>
          <path d="M0 83 C35 74 42 57 88 64 S145 85 174 61 S219 47 258 55 S312 82 345 54 S405 29 432 42 S488 55 520 18 L520 120 L0 120Z" fill="url(#spend-area)" />
          <path className="landing-draw" d="M0 83 C35 74 42 57 88 64 S145 85 174 61 S219 47 258 55 S312 82 345 54 S405 29 432 42 S488 55 520 18" fill="none" stroke="#6366f1" strokeWidth="3" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
          <circle cx="345" cy="54" r="5" fill="#fff" stroke="#6366f1" strokeWidth="3" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
      <div className="flex justify-between pb-3 text-[9px] text-slate-400"><span>JAN</span><span>FEB</span><span>MAR</span><span>APR</span><span>MAY</span><span>JUN</span></div>
    </div>
  );
}

function PreviewStat({ label, value, tint }: { label: string; value: string; tint: "indigo" | "emerald" | "amber" }) {
  const styles = {
    indigo: "bg-indigo-50 text-indigo-700",
    emerald: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
  };
  return <div className="rounded-xl border border-slate-100 bg-white p-2.5 sm:p-3"><div className="text-[9px] font-medium text-slate-400 sm:text-[10px]">{label}</div><div className={`mt-1 inline-block rounded-md px-1.5 py-0.5 text-sm font-bold ${styles[tint]}`}>{value}</div></div>;
}

function ActivityRow({ name, detail, amount, color }: { name: string; detail: string; amount: string; color: string }) {
  return <div className="flex items-center justify-between gap-2"><div className="flex min-w-0 items-center gap-2.5"><span className={`h-2 w-2 shrink-0 rounded-full ${color}`} /><div className="min-w-0"><div className="truncate text-[10px] font-semibold text-slate-700 sm:text-[11px]">{name}</div><div className="mt-0.5 text-[9px] text-slate-400">{detail}</div></div></div><span className="shrink-0 text-[10px] font-semibold tabular-nums text-slate-700">{amount}</span></div>;
}

function FeatureIcon({ name }: { name: "items" | "duplicates" | "reports" }) {
  if (name === "items") {
    return <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true"><path d="M5 7.5h14M5 12h9M5 16.5h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /><circle cx="17" cy="15.5" r="2.5" stroke="currentColor" strokeWidth="1.8" /></svg>;
  }
  if (name === "duplicates") {
    return <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true"><path d="M8 8V5.5A1.5 1.5 0 0 1 9.5 4h9A1.5 1.5 0 0 1 20 5.5v9a1.5 1.5 0 0 1-1.5 1.5H16M5.5 8h9A1.5 1.5 0 0 1 16 9.5v9a1.5 1.5 0 0 1-1.5 1.5h-9A1.5 1.5 0 0 1 4 18.5v-9A1.5 1.5 0 0 1 5.5 8Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" /></svg>;
  }
  return <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6" aria-hidden="true"><path d="M4.5 19V12m5 7V5m5 14v-9m5 9V8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /><path d="M3 19.5h18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>;
}

function WorkflowStep({ number, title, description }: { number: string; title: string; description: string }) {
  return <div className="flex gap-4 rounded-2xl border border-slate-200/80 bg-white/80 p-5 transition hover:border-indigo-200 hover:bg-white sm:gap-5 sm:p-6">
    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-indigo-50 font-mono text-xs font-bold text-indigo-700">{number}</span>
    <div><h3 className="text-sm font-semibold text-slate-900">{title}</h3><p className="mt-1.5 text-sm leading-6 text-slate-600">{description}</p></div>
  </div>;
}
