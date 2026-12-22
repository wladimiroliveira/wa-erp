import { afterAll, afterEach, describe, expect, it } from "vitest";
import { isForeignKeyViolation, isUniqueViolation, violatedIndexOf } from "@/server/lib/prisma-errors";
import { resetDatabase, testPrisma } from "@/server/testing/database";

const MISSING_ID = "018f0000-0000-7000-8000-000000000091";

const failureOf = (write: Promise<unknown>) =>
  write.then(
    () => null,
    (error: unknown) => error,
  );

afterEach(async () => {
  await resetDatabase();
});

afterAll(async () => {
  await testPrisma.$disconnect();
});

// The services tell the conflicts apart by what the database really answers, so nothing is faked here.
describe("the errors of a refused write", () => {
  it.each([
    ["products_description_key", { description: "SUGAR", gtin: null }],
    ["product_packagings_gtin_key", { description: "SALT", gtin: "7891000100103" }],
  ])("names the unique index %s", async (index, { description, gtin }) => {
    const save = (name: string, code: string | null) =>
      testPrisma.product.create({
        data: {
          description: name,
          kind: "GOODS",
          unit: "KILOGRAM",
          packagings: { create: [{ brand: "UNIÃO", content: "1", gtin: code }] },
        },
      });
    await save("SUGAR", "7891000100103");

    const error = await failureOf(save(description, gtin));

    expect(isUniqueViolation(error) && violatedIndexOf(error)).toBe(index);
  });

  it("recognizes a foreign key that points to nothing", async () => {
    const user = { name: "Ana", username: "ana", passwordHash: "x", roleId: MISSING_ID };

    expect(isForeignKeyViolation(await failureOf(testPrisma.user.create({ data: user })))).toBe(true);
  });
});
