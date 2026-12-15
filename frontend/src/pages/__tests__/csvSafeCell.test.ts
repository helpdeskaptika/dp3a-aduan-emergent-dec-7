import { describe, expect, it } from "vitest";

// Mirrors the safeCell() guard in Admin.tsx exportCsv() — CSV formula-injection
// neutralisation (SEC-002): cells starting with = + - @ (or tab/CR) get a leading
// apostrophe so spreadsheet apps treat them as literal text, not formulas.
function safeCell(v: unknown): string {
  const s = String(v);
  return /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
}

describe("SEC-002 CSV export formula-injection guard", () => {
  it("prefixes cells starting with =, +, -, @ with a single quote", () => {
    expect(safeCell("=cmd|' /C calc'!A0")).toBe("'=cmd|' /C calc'!A0");
    expect(safeCell("+1234")).toBe("'+1234");
    expect(safeCell("-1234")).toBe("'-1234");
    expect(safeCell("@SUM(1+1)")).toBe("'@SUM(1+1)");
  });

  it("leaves normal text untouched", () => {
    expect(safeCell("TEST_ Pelapor Otomatis")).toBe("TEST_ Pelapor Otomatis");
    expect(safeCell("DPU-2026-ABCDE-12345")).toBe("DPU-2026-ABCDE-12345");
    expect(safeCell("")).toBe("");
  });
});
