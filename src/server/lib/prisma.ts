import type { PrismaClient } from "@prisma/client";
import { createPrismaClient } from "@/server/lib/prisma-client";

// The environment is not validated here: Next evaluates this module while building, on a machine that
// has no DATABASE_URL. The first query is what connects, and the first request is what validates the
// environment, through `loadEnv`.
//
// In development Next re-evaluates server modules on every edit. Keeping the client on the global
// object is what stops each edit from opening one more pool of connections to the database.
const globalForPrisma = globalThis as typeof globalThis & { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
