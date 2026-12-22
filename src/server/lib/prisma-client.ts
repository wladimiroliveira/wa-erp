import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

const DEFAULT_SCHEMA = "public";

// The driver waits forever by default; a request had better fail than hang on a database that is
// down or has no connection left to give.
const CONNECTION_TIMEOUT_MS = 10_000;

function schemaOf(url: string | undefined): string {
  if (url === undefined || !URL.canParse(url)) return DEFAULT_SCHEMA;

  const schema = new URL(url).searchParams.get("schema") || DEFAULT_SCHEMA;

  if (!/^[a-z_][a-z0-9_]*$/.test(schema)) throw new Error(`"${schema}" is not a schema name this project accepts.`);

  return schema;
}

/**
 * How the driver reaches the database of a URL. It ignores `?schema=`, which only the Prisma CLI
 * reads: `options` tells the generated queries which schema to use, the search path the raw ones.
 */
export function connectionOf(url: string | undefined) {
  const schema = schemaOf(url);

  return {
    pool: {
      connectionString: url,
      connectionTimeoutMillis: CONNECTION_TIMEOUT_MS,
      // Left out for the default schema: a pooler such as PgBouncer refuses startup options.
      ...(schema === DEFAULT_SCHEMA ? {} : { options: `-c search_path=${schema}` }),
    },
    options: { schema },
  };
}

/** Opens no connection: the first query does. */
export function createPrismaClient(url = process.env.DATABASE_URL): PrismaClient {
  const { pool, options } = connectionOf(url);

  return new PrismaClient({ adapter: new PrismaPg(pool, options) });
}
