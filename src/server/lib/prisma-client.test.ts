import { describe, expect, it } from "vitest";
import { connectionOf } from "@/server/lib/prisma-client";

const BASE = "postgresql://postgres:secret@localhost:5432/wa_erp";

describe("connectionOf", () => {
  // The driver ignores `?schema=`. Unless it is carried over by hand, the integration suite, which
  // truncates its schema, would do so to `public`, where the development data lives.
  it("points both the generated queries and the raw ones at the schema of the URL", () => {
    const { pool, options } = connectionOf(`${BASE}?schema=test`);

    expect(options).toEqual({ schema: "test" });
    expect(pool.options).toBe("-c search_path=test");
  });

  it.each(["", "?schema=public"])("sends no startup option for the default schema, in a URL ending in %j", (query) => {
    const { pool, options } = connectionOf(`${BASE}${query}`);

    // A pooler such as PgBouncer refuses the startup options it does not know.
    expect(pool).not.toHaveProperty("options");
    expect(options).toEqual({ schema: "public" });
  });

  it("refuses a schema name that would need quoting", () => {
    expect(() => connectionOf(`${BASE}?schema=a%20b`)).toThrow("schema");
  });

  it("does not fail without a URL, since Next evaluates the module while building", () => {
    expect(() => connectionOf(undefined)).not.toThrow();
  });
});
