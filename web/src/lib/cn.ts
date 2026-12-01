import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: ["small", "body", "heading", "title", "ticket", "ticket-phone"],
      leading: ["ticket", "ticket-phone"],
      radius: ["control", "group", "segment", "card", "pill"],
      shadow: ["card", "dialog"],
      container: ["page", "live", "account", "dialog", "gate"],
      "font-weight": ["title"],
    },
    classGroups: {
      z: [{ z: ["bar", "backdrop", "dialog"] }],
    },
  },
  override: {
    conflictingClassGroups: { "font-size": [] },
  },
});

export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
