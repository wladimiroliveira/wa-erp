import { afterAll, describe, expect, it } from "vitest";
import { prisma } from "@/server/lib/prisma";
import { testPrisma } from "@/server/testing/database";

afterAll(async () => {
  await Promise.all([prisma.$disconnect(), testPrisma.$disconnect()]);
});

describe("the database the integration tests reach", () => {
  it.each([
    ["the application", prisma],
    ["the tests", testPrisma],
  ])("is the test schema for the raw queries of %s", async (_name, client) => {
    expect(await client.$queryRaw`SELECT current_schema()::text AS "schema"`).toEqual([{ schema: "test" }]);
  });
});
