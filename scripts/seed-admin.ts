import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { Admin } from "../src/models/Admin";

/**
 * Load .env.local without extra dependencies. Next.js loads it for the app,
 * but this plain Node script must read it itself.
 */
function loadEnvLocal() {
  const file = path.join(process.cwd(), ".env.local");
  if (!existsSync(file)) return;

  for (const rawLine of readFileSync(file, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const match = /^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(line);
    if (!match) continue;

    const key = match[1];
    let value = match[2].trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

loadEnvLocal();

const MONGODB_URI = process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017/cam-crew";
const NAME = process.env.SEED_ADMIN_NAME ?? "Super Admin";
const EMAIL = (process.env.SEED_ADMIN_EMAIL ?? "admin@example.com").toLowerCase();
const PASSWORD = process.env.SEED_ADMIN_PASSWORD ?? "ChangeMe@12345";
const PEPPER = process.env.HASH_SECRET ?? "dev-only-insecure-pepper";
const SALT_ROUNDS = Number.parseInt(process.env.BCRYPT_SALT_ROUNDS ?? "12", 10) || 12;

async function main() {
  if (PASSWORD.length < 10) {
    throw new Error("SEED_ADMIN_PASSWORD must be at least 10 characters.");
  }

  await mongoose.connect(MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
  console.log("Connected to MongoDB");

  const existing = await Admin.findOne({ email: EMAIL }).lean();
  if (existing) {
    console.log(`Admin ${EMAIL} already exists. Nothing to do.`);
    return;
  }

  const hashpass = await bcrypt.hash(PASSWORD + PEPPER, SALT_ROUNDS);
  await Admin.create({
    name: NAME,
    email: EMAIL,
    hashpass,
    userrole: "superadmin",
    failedLoginAttempts: 0,
  });

  console.log(`Created superadmin ${EMAIL} (${NAME}).`);
  console.log("Sign in, then change the password from your deployment secrets.");
}

main()
  .catch((error) => {
    console.error("Seed failed:", error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect().catch(() => undefined);
  });
