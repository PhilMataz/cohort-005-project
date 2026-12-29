import { describe, expect, it } from "vitest";
import { findOversizedFiles, formatReport, splitAdvice } from "./file-size";

describe("findOversizedFiles", () => {
  it("allows a file of exactly 5,000 tokens and rejects one byte more", () => {
    const atLimit = { path: "app/a.ts", bytes: 20_000 };
    const overLimit = { path: "app/b.ts", bytes: 20_001 };

    expect(findOversizedFiles([atLimit, overLimit])).toEqual([overLimit]);
  });

  it("ignores generated files", () => {
    const generated = [
      { path: "package-lock.json", bytes: 450_000 },
      { path: "drizzle/meta/0012_snapshot.json", bytes: 45_000 },
    ];

    expect(findOversizedFiles(generated)).toEqual([]);
  });
});

describe("splitAdvice", () => {
  it("treats a test inside a module as a test", () => {
    expect(splitAdvice("app/modules/x/tests/x.test.ts")).toContain("describe");
  });

  it("tells a route to move page sections into components", () => {
    expect(splitAdvice("app/routes/team.tsx")).toContain("app/components/");
  });
});

describe("formatReport", () => {
  it("names every file with its estimated size", () => {
    const report = formatReport([
      { path: "app/routes/team.tsx", bytes: 40_000 },
      { path: "scripts/seed.ts", bytes: 92_000 },
    ]);

    expect(report).toContain("app/routes/team.tsx (about 10,000 tokens)");
    expect(report).toContain("scripts/seed.ts (about 23,000 tokens)");
  });
});
