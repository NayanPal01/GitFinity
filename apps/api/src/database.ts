import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/prisma/client.js";

export function createDatabase(connectionString: string) {
  const adapter = new PrismaPg({
    connectionString,
    max: 4,
    idleTimeoutMillis: 15000,
    connectionTimeoutMillis: 8000,
    query_timeout: 10000,
    enableChannelBinding: true,
  });
  return new PrismaClient({ adapter, log: [], errorFormat: "minimal" });
}

export async function checkDatabase(db: ReturnType<typeof createDatabase>) {
  // Check schema availability and role access without loading any records.
  await db.$queryRaw`SELECT id FROM gitfinity.users LIMIT 0`;
  await db.$queryRaw`SELECT user_id FROM gitfinity.profiles LIMIT 0`;
  await db.$queryRaw`SELECT * FROM gitfinity.session_user(NULL::text)`;
}
