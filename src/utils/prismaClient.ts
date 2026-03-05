import { PrismaClient } from "../generated/prisma/client.js";
import { PrismaPg } from "@prisma/adapter-pg";

function createPrismaClient(): PrismaClient {
  const connectionString = process.env["DATABASE_URL"];
  if (!connectionString) {
    throw new Error("DATABASE_URL environment variable is not set");
  }

  const adapter = new PrismaPg({ connectionString });

  return new PrismaClient({
    adapter,
    log:
      process.env["NODE_ENV"] === "development"
        ? ["query", "info", "warn", "error"]
        : ["warn", "error"],
  });
}

// Extend globalThis for dev singleton - it prevents multiple instances on hot reload.
const globalForPrisma = globalThis as typeof globalThis & {
  __prisma?: PrismaClient;
};

const prisma: PrismaClient =
  globalForPrisma.__prisma ?? createPrismaClient();

if (process.env["NODE_ENV"] !== "production") {
  globalForPrisma.__prisma = prisma;
}

export default prisma;