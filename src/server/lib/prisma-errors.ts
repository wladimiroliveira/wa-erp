import { Prisma } from "@prisma/client";

/** Whether a write was refused by a unique index: a concurrent write took the value first. */
export const isUniqueViolation = (error: unknown): error is Prisma.PrismaClientKnownRequestError =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";

/** The unique index that refused the write, by its name in the database, as the driver reports it. */
export function violatedIndexOf(error: Prisma.PrismaClientKnownRequestError): string {
  const meta = error.meta as { driverAdapterError?: { cause?: { constraint?: { index?: string } } } } | undefined;

  return meta?.driverAdapterError?.cause?.constraint?.index ?? "";
}

/** Whether a write was refused by a foreign key: what it points to was removed meanwhile. */
export const isForeignKeyViolation = (error: unknown): error is Prisma.PrismaClientKnownRequestError =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003";
