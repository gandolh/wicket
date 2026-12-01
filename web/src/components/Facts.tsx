import type { ReactNode } from "react";
import { cn } from "../lib/cn";

export function Facts({ children }: { children: ReactNode }) {
  return <dl className="m-0 grid grid-cols-[max-content_1fr] gap-x-4 gap-y-1.5">{children}</dl>;
}

export function Fact({ term, children, numeric = false }: { term: string; children: ReactNode; numeric?: boolean }) {
  return (
    <>
      <dt className="text-ink-muted">{term}</dt>
      <dd className={cn("m-0 min-w-0 wrap-anywhere", numeric && "tabular-nums")}>{children}</dd>
    </>
  );
}

export function FactGrid({ children }: { children: ReactNode }) {
  return <dl className="m-0 mt-3 grid grid-cols-2 gap-x-4 gap-y-3 max-[560px]:mt-1 max-[560px]:gap-y-2">{children}</dl>;
}

export function FactTile({ term, children, mono = false }: { term: string; children: ReactNode; mono?: boolean }) {
  return (
    <div className="min-w-0">
      <dt className="text-small text-ink-muted">{term}</dt>
      <dd className={cn("m-0 text-heading wrap-anywhere", mono && "font-mono")}>{children}</dd>
    </div>
  );
}
