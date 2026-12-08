import { describe, it, expect } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

function walk(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const st = statSync(full);
    if (st.isDirectory()) {
      if (name === "generated") continue;
      out.push(...walk(full));
    } else if (
      /\.(ts|tsx|js|jsx|md)$/.test(name) &&
      !/\.test\.(ts|tsx)$/.test(name)
    ) {
      out.push(full);
    }
  }
  return out;
}

const FORBIDDEN = [
  /lorem ipsum/i,
  /dolor sit amet/i,
  /\[\s*insert[^\]]*\]/i,
  /your (?:text|title|copy|headline|description) here/i,
  /coming soon/i,
  /\bTODO\b/i,
  /\bFIXME\b/i,
  /\bTBD\b/i,
  /\bXXX\b/,
  /\bHACK\b/i,
  /Phase \d/i,
  /\bOLIVERA\b/, // brand must use accent: OLIVÉRA
];

const ROOTS = [
  join(process.cwd(), "src"),
  join(process.cwd(), "prisma", "seed.ts"),
];

describe("content quality", () => {
  it("has no placeholder or inconsistent brand text in src", () => {
    const files = ROOTS.flatMap((r) => {
      try {
        const st = statSync(r);
        if (st.isDirectory()) return walk(r);
        return [r];
      } catch {
        return [];
      }
    });
    const violations: string[] = [];
    for (const file of files) {
      const content = readFileSync(file, "utf8");
      for (const pattern of FORBIDDEN) {
        const match = content.match(pattern);
        if (match) {
          violations.push(
            `${relative(process.cwd(), file)}: ${pattern} -> ${match[0]}`,
          );
        }
      }
    }
    expect(violations, violations.join("\\n")).toEqual([]);
  });
});
