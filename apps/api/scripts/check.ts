import { loadConfig } from "../src/config.js";
import { createDatabase, checkDatabase } from "../src/database.js";
import { target } from "../src/target.js";

async function verify() {
  const db = createDatabase(loadConfig().database);
  try {
    await checkDatabase(db);
    const [access] = await db.$queryRaw<{ safe: boolean }[]>`
      SELECT current_user = ${target.role}
        AND NOT pg_has_role(current_user, 'neon_superuser', 'member')
        AND NOT has_schema_privilege(current_user, 'gitfinity', 'CREATE')
        AND row_security_active('gitfinity.users')
        AND row_security_active('gitfinity.profiles')
        AND row_security_active('gitfinity.profile_projects')
        AND NOT has_table_privilege(current_user, 'gitfinity.profile_projects', 'INSERT,UPDATE,DELETE,TRUNCATE')
        AND row_security_active('gitfinity.sessions')
        AND row_security_active('gitfinity.github_accounts')
        AND NOT has_table_privilege(current_user, 'gitfinity.sessions', 'INSERT,UPDATE,DELETE,TRUNCATE')
        AND NOT has_table_privilege(current_user, 'gitfinity.github_accounts', 'INSERT,UPDATE,DELETE,TRUNCATE')
        AND NOT has_table_privilege(current_user, 'gitfinity.users', 'INSERT,UPDATE,DELETE,TRUNCATE')
        AND NOT has_table_privilege(current_user, 'gitfinity.profiles', 'INSERT,UPDATE,DELETE,TRUNCATE')
        AS safe`;
    if (!access.safe) throw new Error();
    console.log("Development schema reachable. Direct table writes blocked and row security active.");
  } finally {
    await db.$disconnect();
  }
}

verify().catch(() => {
  console.error("Database check failed. Verify development credentials, migration state and grants.");
  process.exitCode = 1;
});
