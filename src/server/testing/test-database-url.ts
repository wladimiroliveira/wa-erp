export const TEST_SCHEMA = "test";

// The integration suite truncates every table of the schema it is pointed at, so it only ever runs
// against the one that exists for it. The message leaves the URL out: it carries the password.
export function requireTestDatabaseUrl(url: string | undefined): string {
  if (!url) {
    throw new Error("TEST_DATABASE_URL is required to run integration tests. See .example.env.");
  }

  if (new URL(url).searchParams.get("schema") !== TEST_SCHEMA) {
    throw new Error(`TEST_DATABASE_URL must name the schema "${TEST_SCHEMA}": the suite truncates every table in it.`);
  }

  return url;
}
