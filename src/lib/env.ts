function readInt(name: string, fallback: number, min: number, max: number): number {
  const raw = process.env[name];
  const parsed = raw === undefined || raw.trim() === "" ? NaN : Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(Math.max(parsed, min), max);
}

function readList(name: string): string[] {
  return (process.env[name] ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? "development",
  isProd: process.env.NODE_ENV === "production",
  appUrl: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  mongodbUri: process.env.MONGODB_URI ?? "mongodb://127.0.0.1:27017/cam-crew",

  // Development fallbacks keep the app bootable, but production requires
  // real secrets (see README / .env.example).
  jwtSecret:
    process.env.JWT_SECRET && process.env.JWT_SECRET.length >= 32
      ? process.env.JWT_SECRET
      : "dev-only-insecure-jwt-secret-change-before-production",
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? "1d",
  hashSecret: process.env.HASH_SECRET ?? "dev-only-insecure-pepper",
  bcryptSaltRounds: readInt("BCRYPT_SALT_ROUNDS", 12, 4, 15),
  cookieName: process.env.COOKIE_NAME ?? "admin_token",

  allowedOrigins: readList("ALLOWED_ORIGINS"),

  formRateMax: readInt("RATE_LIMIT_FORM_MAX", 5, 1, 1000),
  formRateWindowSec: readInt("RATE_LIMIT_FORM_WINDOW_MIN", 15, 1, 1440) * 60,
  loginRateMax: readInt("RATE_LIMIT_LOGIN_MAX", 5, 1, 1000),
  loginRateWindowSec: readInt("RATE_LIMIT_LOGIN_WINDOW_MIN", 15, 1, 1440) * 60,
  apiRateMax: readInt("RATE_LIMIT_API_MAX", 100, 1, 10000),
  apiRateWindowSec: readInt("RATE_LIMIT_API_WINDOW_SEC", 60, 1, 86400),

  loginMaxAttempts: readInt("LOGIN_MAX_ATTEMPTS", 5, 1, 50),
  loginLockMs: readInt("LOGIN_LOCK_MINUTES", 15, 1, 1440) * 60 * 1000,

  seed: {
    name: process.env.SEED_ADMIN_NAME ?? "Super Admin",
    email: (process.env.SEED_ADMIN_EMAIL ?? "admin@example.com").toLowerCase(),
    password: process.env.SEED_ADMIN_PASSWORD ?? "ChangeMe@12345",
  },
};

export const MAX_JSON_BODY_BYTES = 32 * 1024;
