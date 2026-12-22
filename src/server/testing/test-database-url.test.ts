import { describe, expect, it } from "vitest";
import { requireTestDatabaseUrl } from "@/server/testing/test-database-url";

const BASE = "postgresql://postgres:secret@localhost:5432/wa_erp";

describe("requireTestDatabaseUrl", () => {
  it("hands back a URL that names the test schema", () => {
    expect(requireTestDatabaseUrl(`${BASE}?schema=test`)).toBe(`${BASE}?schema=test`);
  });

  it("refuses a missing URL", () => {
    expect(() => requireTestDatabaseUrl(undefined)).toThrow("TEST_DATABASE_URL is required");
  });

  // Prisma falls back to `public`, where the development data lives, when the URL names no schema.
  it.each(["?schema=public", "?schema=", ""])("refuses a URL ending in %j, without leaking it", (query) => {
    const attempt = () => requireTestDatabaseUrl(`${BASE}${query}`);

    expect(attempt).toThrow('must name the schema "test"');
    expect(attempt).not.toThrow("secret");
  });
});
