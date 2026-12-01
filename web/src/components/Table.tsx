import type { ReactNode } from "react";
import { cn } from "../lib/cn";

export function Table({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "overflow-x-auto",
        "max-[379px]:[&_td]:px-2 max-[379px]:[&_th]:px-2",
        "max-[379px]:[&_td:first-child]:pl-3 max-[379px]:[&_th:first-child]:pl-3",
        "max-[379px]:[&_td:last-child]:pr-3 max-[379px]:[&_th:last-child]:pr-3",
        className,
      )}
    >
      <table className="w-full border-collapse [&_tbody_tr:last-child_td]:border-b-0">{children}</table>
    </div>
  );
}

export function Th({ children, right = false }: { children: ReactNode; right?: boolean }) {
  return (
    <th
      scope="col"
      className={cn(
        "border-b border-line px-4 py-2 text-small font-medium whitespace-nowrap text-ink-muted max-[560px]:px-3 max-[560px]:py-1.5",
        right ? "text-right" : "text-left",
      )}
    >
      {children}
    </th>
  );
}

export function Td({
  children,
  right = false,
  mono = false,
  className,
}: {
  children: ReactNode;
  right?: boolean;
  mono?: boolean;
  className?: string;
}) {
  return (
    <td
      className={cn(
        "h-10 border-b border-line px-4 whitespace-nowrap max-[560px]:px-3 max-[560px]:text-[16px]",
        right ? "text-right" : "text-left",
        mono && "font-mono font-medium",
        className,
      )}
    >
      {children}
    </td>
  );
}

export function EmptyRow({ children }: { children: ReactNode }) {
  return <p className="m-0 px-4 py-4 text-ink-muted">{children}</p>;
}
