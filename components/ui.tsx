import { ReactNode } from "react";
import clsx from "clsx";

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={clsx("rounded-2xl bg-white/80 p-6 shadow-card", className)}>
      {children}
    </div>
  );
}

export function Button({
  children,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={clsx(
        "rounded-full bg-ink px-5 py-2 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:bg-black",
        className
      )}
    >
      {children}
    </button>
  );
}

export function Badge({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-full bg-ink/5 px-3 py-1 text-xs text-ink">
      {children}
    </span>
  );
}
