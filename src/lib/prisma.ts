import "dotenv/config";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

let prismaInstance: PrismaClient | null = null;

function getPrismaClient(): PrismaClient {
  if (prismaInstance) return prismaInstance;

  // Retrieve global instance in development to prevent hot-reload connection exhaustion
  if (process.env.NODE_ENV !== "production" && globalForPrisma.prisma) {
    prismaInstance = globalForPrisma.prisma;
    return prismaInstance;
  }

  const connectionString = process.env.DATABASE_URL || "";
  console.log("Lazy-loading PrismaClient (pg TCP). DATABASE_URL length =", connectionString.length, "starts with =", connectionString.substring(0, 15));

  if (connectionString) {
    const pool = new Pool({ connectionString });
    prismaInstance = new PrismaClient({
      adapter: new PrismaPg(pool),
      log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
    });

    if (process.env.NODE_ENV !== "production") {
      globalForPrisma.prisma = prismaInstance;
    }
  } else {
    console.warn("Lazy-loading PrismaClient: DATABASE_URL is empty! Using fallback placeholder.");
    const dummyPool = new Pool({ connectionString: "postgresql://placeholder-during-build:5432/db" });
    prismaInstance = new PrismaClient({
      adapter: new PrismaPg(dummyPool),
    });
  }

  return prismaInstance;
}

// Export a Proxy to act as the prisma client singleton lazily
export const prisma = new Proxy({} as PrismaClient, {
  get(target, prop, receiver) {
    if (prop === "toJSON" || prop === "then" || prop === "__esModule") {
      return undefined;
    }
    const client = getPrismaClient();
    const value = Reflect.get(client, prop, receiver);
    if (typeof value === "function") {
      return value.bind(client);
    }
    return value;
  },
});
