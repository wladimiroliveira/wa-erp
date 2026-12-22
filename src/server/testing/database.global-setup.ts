import { execSync } from "node:child_process";
import { requireTestDatabaseUrl } from "@/server/testing/test-database-url";

// The test suite lives in its own Postgres schema of the development database. Prisma creates the
// schema named in the connection string, so no extra database has to be provisioned by hand.
export default function setup() {
  const url = requireTestDatabaseUrl(process.env.TEST_DATABASE_URL);

  execSync("npx prisma migrate deploy", { env: { ...process.env, DATABASE_URL: url }, stdio: "inherit" });
}
