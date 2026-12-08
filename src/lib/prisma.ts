import path from "node:path";
import { PrismaClient } from "../generated/prisma/client";

function resolveDatasourceUrl(): string | undefined {
  const raw = process.env.DATABASE_URL;
  if (!raw) return undefined;
  if (!raw.startsWith("file:")) return raw;
  const filePath = raw.slice("file:".length);
  if (path.isAbsolute(filePath)) return raw;
  // SQLite relative paths are resolved against the project's prisma directory
  // (where schema.prisma lives) so the runtime works regardless of cwd.
  const relative = filePath.replace(/^\.\//, "");
  // Local .env uses "file:./dev.db" (resolved under prisma/); Vercel uses
  // "file:./prisma/dev.db". Normalize both to "<root>/prisma/dev.db".
  const normalized = relative.startsWith("prisma/")
    ? relative
    : `prisma/${relative}`;
  const absolute = path
    .resolve(process.cwd(), normalized)
    .replace(/\\/g, "/");
  return `file:${absolute}`;
}

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

// Resolve relative SQLite paths to absolute so the runtime works regardless of cwd.
const resolvedUrl = resolveDatasourceUrl();
if (resolvedUrl) process.env.DATABASE_URL = resolvedUrl;

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
