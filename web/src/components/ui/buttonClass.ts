import { cn } from "../../lib/cn";

const VARIANTS = {
  default: "border-line-control bg-surface-sunk text-ink hover:bg-line",
  primary: "border-accent bg-accent-soft text-ink hover:brightness-95",
  danger: "border-danger-line bg-transparent text-danger hover:bg-danger/8",
  "danger-tint": "border-danger-line bg-danger-wash text-danger hover:bg-danger/20",
  "danger-solid": "border-danger bg-danger text-surface hover:brightness-108",
  link: "min-h-0 border-0 bg-transparent p-0 font-normal text-accent underline",
} as const;

export type ButtonVariant = keyof typeof VARIANTS;

export function buttonClass(variant: ButtonVariant = "default", className?: string): string {
  return cn(
    "inline-flex min-h-10 cursor-pointer items-center justify-center rounded-control border px-4 font-bold whitespace-nowrap max-[560px]:min-h-11",
    "disabled:cursor-default disabled:opacity-60",
    VARIANTS[variant],
    className,
  );
}
