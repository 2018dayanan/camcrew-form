import { connectDB } from "@/lib/db";
import { RateLimit } from "@/models/RateLimit";

export interface RateLimitResult {
  ok: boolean;
  remaining: number;
  retryAfter: number;
}

type MemoryEntry = { count: number; resetAt: number };

const globalForLimiter = globalThis as unknown as {
  rateLimitMemory?: Map<string, MemoryEntry>;
};

const memory = (globalForLimiter.rateLimitMemory ??= new Map<string, MemoryEntry>());

function memoryLimit(key: string, max: number, windowSec: number): RateLimitResult {
  const now = Date.now();
  const windowMs = windowSec * 1000;
  const entry = memory.get(key);

  if (!entry || entry.resetAt <= now) {
    if (memory.size > 5000) {
      for (const [entryKey, value] of memory) {
        if (value.resetAt <= now) memory.delete(entryKey);
      }
    }
    memory.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, remaining: max - 1, retryAfter: windowSec };
  }

  entry.count += 1;
  return {
    ok: entry.count <= max,
    remaining: Math.max(0, max - entry.count),
    retryAfter: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
  };
}

/**
 * Count one hit for `key`. Counters live in MongoDB with a TTL index so they
 * work on serverless platforms; if the database is unreachable we fall back to
 * an in-process map (single instance only).
 */
export async function rateLimit(
  key: string,
  max: number,
  windowSec: number,
): Promise<RateLimitResult> {
  const now = new Date();
  const expireAt = new Date(now.getTime() + windowSec * 1000);

  try {
    await connectDB();
    const doc = await RateLimit.findOneAndUpdate(
      { key },
      {
        $inc: { count: 1 },
        $setOnInsert: { expireAt, updatedAt: now },
      },
      { new: true, upsert: true },
    ).lean();

    if (!doc) return memoryLimit(key, max, windowSec);

    if (new Date(doc.expireAt).getTime() <= now.getTime()) {
      // Window ended but the TTL monitor has not removed the document yet.
      await RateLimit.updateOne(
        { _id: doc._id },
        { $set: { count: 1, expireAt, updatedAt: now } },
      );
      return { ok: true, remaining: max - 1, retryAfter: windowSec };
    }

    return {
      ok: doc.count <= max,
      remaining: Math.max(0, max - doc.count),
      retryAfter: Math.max(
        1,
        Math.ceil((new Date(doc.expireAt).getTime() - now.getTime()) / 1000),
      ),
    };
  } catch (error) {
    console.error(
      "[rate-limit] MongoDB unavailable, using in-memory fallback:",
      error instanceof Error ? error.message : error,
    );
    return memoryLimit(key, max, windowSec);
  }
}
