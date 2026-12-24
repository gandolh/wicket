const FRAME = /^\s+at .+/;

/** The frames are read after the message, which can have lines that look like them; no match gives none. */
function frames({ message, stack }: Error): string[] {
  if (typeof stack !== "string") return [];
  const said = typeof message === "string" ? message : "";
  const from = stack.indexOf(said);
  if (from === -1) return [];
  return stack
    .slice(from + said.length)
    .split("\n")
    .filter((line) => FRAME.test(line))
    .map((line) => line.trim());
}

/** What the log keeps of an uncaught error: where it came from, never what it says, which can hold a caller's text. */
export function uncaughtFields(error: Error): { name: string; code: string | undefined; frames: string[] } {
  return { name: error.name, code: (error as NodeJS.ErrnoException).code, frames: frames(error) };
}
