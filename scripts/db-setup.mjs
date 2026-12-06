// Creates the database (if missing) and applies db/schema.sql. Run: npm run db:setup
import fs from "node:fs";
import pg from "pg";

const env = Object.fromEntries(
  fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l))
    .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]),
);
if (!env.DATABASE_URL) throw new Error("Add DATABASE_URL to .env.local first (and save the file)");
const url = new URL(env.DATABASE_URL);
const dbName = url.pathname.slice(1) || "amora";

const admin = new URL(url);
admin.pathname = "/postgres";
// On cPanel the database is made in the cPanel "PostgreSQL Databases" page and the user can't reach
// the "postgres" database, so creating it here is only tried when that works (local pgAdmin).
try {
  const c1 = new pg.Client({ connectionString: admin.toString() });
  await c1.connect();
  const exists = await c1.query("select 1 from pg_database where datname = $1", [dbName]);
  if (!exists.rowCount) {
    await c1.query(`create database "${dbName.replace(/"/g, "")}"`);
    console.log(`Created database ${dbName}`);
  }
  await c1.end();
} catch {
  console.log(`Skipping database creation (no access to "postgres"); using existing database ${dbName}`);
}

const c2 = new pg.Client({ connectionString: url.toString() });
await c2.connect();
await c2.query(fs.readFileSync("db/schema.sql", "utf8"));
await c2.end();
console.log(`Schema applied to ${dbName}`);
