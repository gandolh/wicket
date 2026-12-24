import { describe, expect, it } from "vitest";
import { uncaughtFields } from "./uncaught.js";

const logged = (error: Error): string => JSON.stringify(uncaughtFields(error));

describe("what the log keeps of an uncaught error", () => {
  it("names the kind, the file and the line, and nothing of the message", () => {
    const error = Object.assign(new TypeError("TEXT-of-a-caller-51be"), { code: "E_SOMETHING" });
    const fields = uncaughtFields(error);
    expect(fields).toMatchObject({ name: "TypeError", code: "E_SOMETHING" });
    expect(fields.frames[0]).toMatch(/^at .*uncaught\.test\.ts:\d+:\d+/);
    expect(logged(error)).not.toContain("TEXT-of-a-caller-51be");
  });

  it("leaves out message lines that look like frames", () => {
    const error = new Error("first\n    at TEXT-of-a-caller-9c04 (a.js:1:1)");
    expect(uncaughtFields(error).frames.length).toBeGreaterThan(0);
    expect(logged(error)).not.toContain("TEXT-of-a-caller-9c04");
  });

  it("gives no frames when the stack no longer matches the message", () => {
    const error = new Error("before\n    at TEXT-of-a-caller-30aa (a.js:1:1)");
    expect(error.stack).toContain("before");
    error.message = "after";
    expect(uncaughtFields(error).frames).toEqual([]);
  });
});
