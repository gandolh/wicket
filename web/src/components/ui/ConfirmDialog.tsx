import { AlertDialog } from "@base-ui/react/alert-dialog";
import { useRef, useState, type ReactNode } from "react";
import { buttonClass, type ButtonVariant } from "./buttonClass";

const ACTION = "min-h-11 px-5 max-[560px]:min-h-12 max-[560px]:flex-1 max-[560px]:text-heading";

export function ConfirmDialog({
  label,
  title,
  description,
  confirmLabel,
  danger = false,
  triggerVariant,
  triggerClassName,
  run,
}: {
  label: string;
  title: string;
  description: ReactNode;
  confirmLabel: string;
  danger?: boolean;
  triggerVariant?: ButtonVariant;
  triggerClassName?: string;
  run: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);

  const confirm = () => {
    if (pending) return;
    setPending(true);
    void run().finally(() => {
      setPending(false);
      setOpen(false);
    });
  };

  return (
    <AlertDialog.Root open={open} onOpenChange={(next) => !pending && setOpen(next)}>
      <AlertDialog.Trigger className={buttonClass(triggerVariant ?? (danger ? "danger" : "default"), triggerClassName)}>
        {label}
      </AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="fixed inset-0 z-backdrop bg-scrim" />
        <AlertDialog.Popup
          className="fixed top-1/2 left-1/2 z-dialog w-[min(var(--container-dialog),calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 rounded-card border border-line-strong bg-surface px-6 pt-5 pb-6 text-ink shadow-dialog max-[560px]:p-5"
          initialFocus={cancelRef}
        >
          <AlertDialog.Title className="mb-2 text-title font-bold">{title}</AlertDialog.Title>
          <AlertDialog.Description render={<div className="max-[560px]:text-[16px] max-[560px]:leading-6" />}>
            {description}
          </AlertDialog.Description>
          <div className="mt-5 flex justify-end gap-2">
            <AlertDialog.Close ref={cancelRef} className={buttonClass("default", ACTION)} disabled={pending}>
              Cancel
            </AlertDialog.Close>
            <button
              type="button"
              className={buttonClass(danger ? "danger-solid" : "primary", ACTION)}
              disabled={pending}
              onClick={confirm}
            >
              {pending ? "Working…" : confirmLabel}
            </button>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
