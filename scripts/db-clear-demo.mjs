// Removes every demo and tester account (emails ending in @amora.test) and their data.
// Run before going live if db:seed was ever used on this database: npm run db:clear-demo
import fs from "node:fs";
import pg from "pg";

const fileEnv = fs.existsSync(".env.local")
  ? Object.fromEntries(
      fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l))
        .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]),
    )
  : {};
const url = process.env.DATABASE_URL || fileEnv.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is missing");

const db = new pg.Client({ connectionString: url });
await db.connect();
const { rowCount } = await db.query("delete from users where email like '%@amora.test'");
await db.end();
console.log(`Removed ${rowCount} demo account(s).`);
