// Fills the database with demo users so you can test swiping, matches, chat, limits and admin.
// Run: npm run db:seed   (safe to run again: it deletes and recreates only the @amora.test accounts)
// Every demo account's password is: test1234
import fs from "node:fs";
import path from "node:path";
import { randomBytes, scryptSync } from "node:crypto";
import pg from "pg";

const env = Object.fromEntries(
  fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l))
    .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).trim()]),
);
if (!env.DATABASE_URL) throw new Error("Add DATABASE_URL to .env.local first (and save the file)");
// Demo people must never reach the live site.
const site = env.NEXT_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_SITE_URL || "";
if ((process.env.NODE_ENV === "production" || (site && !/localhost|127\.0\.0\.1/.test(site))) && !process.argv.includes("--force")) {
  throw new Error("db:seed adds demo users and is for local testing only. Refusing to run against a live site.");
}

const PASSWORD = "test1234";
function hashPassword(pw) {
  const salt = randomBytes(16);
  return `scrypt$${salt.toString("base64")}$${scryptSync(pw, salt, 64).toString("base64")}`;
}

const cities = ["Kathmandu", "Lalitpur", "Bhaktapur", "Pokhara", "Chitwan"];
const bios = [
  "Momo lover, weekend hiker, looking for someone to explore Nagarkot with.",
  "Coffee in Thamel, books, and long walks. Tell me your favourite song.",
  "Software engineer by day, guitarist by night.",
  "Love travelling, photography and trying new food.",
  "Family person, simple and honest. Let's talk!",
  "Gym, football and cooking dal bhat the right way.",
];

// [name, gender, photo]: every person has their own photo in public/photos.
const demo = [
  ["Srijana", "woman", "srijana"], ["Prakriti", "woman", "prakriti"], ["Anisha", "woman", "anisha"],
  ["Sita", "woman", "sita"], ["Pooja", "woman", "pooja"], ["Nisha", "woman", "nisha"],
  ["Kritika", "woman", "kritika"], ["Asmita", "woman", "asmita"],
  ["Aarav", "man", "aarav"], ["Rohan", "man", "rohan"], ["Bikash", "man", "bikash"],
  ["Suman", "man", "suman"], ["Nabin", "man", "nabin"], ["Sagar", "man", "sagar"],
  ["Dipesh", "man", "dipesh"],
];
// Two accounts for you to log in with in two browsers and chat with each other.
const testers = [
  ["Test Ram", "man", "ram", "ram@amora.test"],
  ["Test Gita", "woman", "gita", "gita@amora.test"],
];

const uploads = path.resolve(env.UPLOAD_DIR || "uploads", "photos");
const db = new pg.Client({ connectionString: env.DATABASE_URL });
await db.connect();
await db.query("begin");

// Remove the old demo accounts and their photo folders.
const old = await db.query("delete from users where email like '%@amora.test' returning id");
for (const { id } of old.rows) fs.rmSync(path.join(uploads, id), { recursive: true, force: true });

async function makeUser(name, gender, photo, email, i) {
  const { rows } = await db.query("insert into users (email, password_hash, email_verified_at) values ($1, $2, now()) returning id", [email, hashPassword(PASSWORD)]);
  const id = rows[0].id;
  const age = 21 + (i % 10);
  await db.query(
    `insert into profiles (id, display_name, birthdate, gender, interested_in, city, bio, verified, verification_status, last_active_at)
     values ($1, $2, (now() - make_interval(years => $3, days => 30))::date, $4, 'everyone', $5, $6, $7, $8, now() - make_interval(mins => $9))`,
    [id, name, age, gender, cities[i % cities.length], bios[i % bios.length], i % 3 === 0, i % 3 === 0 ? "approved" : "none", i * 7],
  );
  fs.mkdirSync(path.join(uploads, id), { recursive: true });
  fs.copyFileSync(path.join("public", "photos", `${photo}.jpg`), path.join(uploads, id, "1.jpg"));
  await db.query("insert into photos (user_id, path, position) values ($1, $2, 0)", [id, `${id}/1.jpg`]);
  return id;
}

const ids = [];
for (const [i, [name, gender, photo]] of demo.entries()) ids.push(await makeUser(name, gender, photo, `${name.toLowerCase()}@amora.test`, i));
const testerIds = [];
for (const [i, [name, gender, photo, email]] of testers.entries()) testerIds.push(await makeUser(name, gender, photo, email, i + 3));

async function match(a, b, lines = []) {
  const [x, y] = a < b ? [a, b] : [b, a];
  await db.query("insert into swipes (swiper_id, target_id, kind) values ($1,$2,'like'),($2,$1,'like') on conflict do nothing", [a, b]);
  const { rows } = await db.query("insert into matches (user_a, user_b) values ($1, $2) returning id", [x, y]);
  for (const [who, body] of lines) await db.query("insert into messages (match_id, sender_id, body) values ($1, $2, $3)", [rows[0].id, who === 0 ? a : b, body]);
}

// Ram and Gita are matched with a short chat (2 messages, so 1 free message is left before the 3-message limit).
await match(testerIds[0], testerIds[1], [[0, "Namaste Gita! How are you?"], [1, "Hi Ram! I'm good, you?"]]);

// Real (non-demo) accounts, plus the two testers, get: likes from 5 demo users (like back = instant match)
// and 2 ready matches with a message waiting.
const real = (await db.query("select id from users where email not like '%@amora.test'")).rows.map((r) => r.id);
for (const me of [...real, ...testerIds]) {
  for (const liker of ids.slice(0, 3).concat(ids.slice(8, 10))) {
    await db.query("insert into swipes (swiper_id, target_id, kind) values ($1, $2, 'like') on conflict do nothing", [liker, me]);
  }
  await match(me, ids[5], [[1, "Hey! Nice to match with you 😊"]]);
  await match(me, ids[12], [[1, "Hi! Where are you from?"]]);
  await db.query("insert into coin_ledger (user_id, delta, reason, ref) values ($1, 100, 'seed', 'demo coins')", [me]);
}

// Something for the admin panel: one report and one pending selfie check.
await db.query("insert into reports (reporter_id, reported_id, reason, details) values ($1, $2, 'fake', 'Demo report: photo looks fake')", [ids[1], ids[13]]);
fs.mkdirSync(path.resolve(env.UPLOAD_DIR || "uploads", "selfies", ids[4]), { recursive: true });
fs.copyFileSync(path.join("public", "photos", "prakriti.jpg"), path.resolve(env.UPLOAD_DIR || "uploads", "selfies", ids[4], "selfie.jpg"));
await db.query("update profiles set verification_status = 'pending', selfie_path = $2 where id = $1", [ids[4], `${ids[4]}/selfie.jpg`]);

await db.query("commit");
await db.end();
console.log(`Seeded ${demo.length} demo users + 2 testers (ram@amora.test, gita@amora.test, password ${PASSWORD}).`);
console.log(`Gave ${real.length} real account(s) likes, 2 matches and 100 coins.`);
