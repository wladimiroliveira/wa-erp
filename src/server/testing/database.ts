import { createPrismaClient } from "@/server/lib/prisma-client";
import { TEST_SCHEMA } from "@/server/testing/test-database-url";

// vitest.config.ts points DATABASE_URL at the test schema for this project, so the tests and the
// application under test talk to the same database.
export const testPrisma = createPrismaClient();

const TABLES = [
  "sessions",
  "table_layouts",
  "product_markups",
  "production_leftovers",
  "production_item_inputs",
  "production_items",
  "productions",
  "pre_weighing_items",
  "pre_weighings",
  "recipe_ingredients",
  "recipes",
  "stock_losses",
  "stock_outflows",
  "product_prices",
  "loss_reasons",
  "stock_movements",
  "stock_lots",
  "product_stocks",
  "products",
  "suppliers",
  "refresh_tokens",
  "users",
  "roles",
];

// Truncating beats deleting row by row: it resets every table in one statement and does not depend
// on the order the foreign keys were declared in. The schema is spelled out so that a connection that
// lost its search path fails here instead of emptying the development data in `public`.
export async function resetDatabase(): Promise<void> {
  await testPrisma.$executeRawUnsafe(
    `TRUNCATE TABLE ${TABLES.map((table) => `"${TEST_SCHEMA}"."${table}"`).join(", ")} RESTART IDENTITY CASCADE`,
  );
}
