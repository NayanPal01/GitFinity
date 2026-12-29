import type { Identity } from "./github.js";
import type { PrismaClient } from "./generated/prisma/client.js";

export type Account = { login: string; handle: string | null };
export type Claim = "created" | "taken" | "expired" | "already_set";

export function sessions(db: Pick<PrismaClient, "$queryRaw">) {
  return {
    async start(person: Identity, digest: string, previous: string | null) {
      await db.$queryRaw`SELECT gitfinity.start_session(${BigInt(person.id)}, ${person.login}, ${digest}, ${previous}::text)`;
    },
    async read(digest: string): Promise<Account | null> {
      const [account] = await db.$queryRaw<Account[]>`SELECT * FROM gitfinity.session_user(${digest})`;
      return account ?? null;
    },
    async claim(digest: string, handle: string) {
      const [result] = await db.$queryRaw<{ status: Claim }[]>`
        SELECT gitfinity.claim_handle(${digest}, ${handle}) AS status`;
      return result.status;
    },
    async revoke(digest: string) {
      await db.$queryRaw`SELECT gitfinity.end_session(${digest})`;
    },
  };
}

export type Sessions = ReturnType<typeof sessions>;
