import type { ReactNode } from "react";

export default function PageHeader({
  overline,
  title,
  subtitle,
  children,
  testId,
}: {
  overline: string;
  title: string;
  subtitle?: string;
  children?: ReactNode;
  testId: string;
}) {
  return (
    <section className="relative overflow-hidden bg-[#082F2C] text-white" data-testid={testId}>
      <div className="pointer-events-none absolute -right-24 -top-24 size-80 rounded-full bg-orange-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 left-1/3 size-72 rounded-full bg-teal-400/10 blur-3xl" />
      <div className="relative mx-auto max-w-7xl px-4 py-14 md:py-20">
        <p className="animate-fade-up text-xs font-bold uppercase tracking-[0.18em] text-amber-400">{overline}</p>
        <h1 className="animate-fade-up mt-3 max-w-3xl text-3xl font-extrabold tracking-tight md:text-5xl">{title}</h1>
        {subtitle && <p className="animate-fade-up mt-4 max-w-2xl leading-relaxed text-slate-200">{subtitle}</p>}
        {children}
      </div>
    </section>
  );
}
