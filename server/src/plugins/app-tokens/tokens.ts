import { createHash, timingSafeEqual } from "node:crypto";

const MIN_TOKEN_LENGTH = 32;

const APP_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export class TokenConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TokenConfigError";
  }
}

function digest(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest();
}

export class AppTokens {
  private readonly digests: ReadonlyMap<string, Buffer>;

  private constructor(digests: ReadonlyMap<string, Buffer>) {
    this.digests = digests;
  }

  get apps(): string[] {
    return [...this.digests.keys()];
  }

  static parse(value: string | undefined): AppTokens {
    const digests = new Map<string, Buffer>();
    const seen = new Set<string>();
    const problems: string[] = [];
    const entries = (value ?? "")
      .split(",")
      .map((entry) => entry.trim())
      .filter((entry) => entry !== "");
    entries.forEach((entry, index) => {
      const at = entry.indexOf("=");
      const name = at === -1 ? "" : entry.slice(0, at).trim();
      const token = at === -1 ? "" : entry.slice(at + 1).trim();
      const label = name !== "" ? `"${name}"` : `entry ${index + 1}`;
      if (at === -1) {
        problems.push(`WICKET_APP_TOKENS: ${label} is not app=token.`);
        return;
      }
      if (!APP_NAME.test(name)) {
        problems.push(
          `WICKET_APP_TOKENS: ${label} is not an app name (lowercase letters, digits and dashes, like just-a-bot).`,
        );
        return;
      }
      if (digests.has(name)) {
        problems.push(`WICKET_APP_TOKENS: "${name}" is listed twice.`);
        return;
      }
      if (token.length < MIN_TOKEN_LENGTH || /\s/.test(token)) {
        problems.push(
          `WICKET_APP_TOKENS: the token for "${name}" is shorter than ${MIN_TOKEN_LENGTH} characters or has spaces. Make one with \`openssl rand -hex 32\`.`,
        );
        return;
      }
      if (seen.has(token)) {
        problems.push(`WICKET_APP_TOKENS: "${name}" has the same token as another app. Give each app its own.`);
        return;
      }
      seen.add(token);
      digests.set(name, digest(token));
    });
    if (problems.length > 0) throw new TokenConfigError(problems.join("\n"));
    return new AppTokens(digests);
  }

  appFor(header: string | undefined): string | undefined {
    const token = /^Bearer\s+(\S+)\s*$/i.exec(header ?? "")?.[1];
    if (token === undefined) return undefined;
    const presented = digest(token);
    let found: string | undefined;
    for (const [name, expected] of this.digests) {
      if (timingSafeEqual(presented, expected) && found === undefined) found = name;
    }
    return found;
  }
}
