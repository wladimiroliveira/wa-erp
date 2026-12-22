import { defineConfig } from "prisma/config";
import { loadDotenv } from "./src/server/lib/dotenv.ts";

loadDotenv();

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  // Read without `env()`, which throws when the variable is missing: `prisma generate` runs at
  // install, on machines that have no database.
  datasource: { url: process.env.DATABASE_URL ?? "" },
});
