import { connectDB } from "@/lib/db";
import { AuditLog } from "@/models/AuditLog";

export interface AuditEntry {
  actorId?: string;
  actorEmail?: string;
  action: string;
  targetType?: string;
  targetId?: string;
  details?: Record<string, unknown>;
  ip?: string;
}

/** Best effort: audit failures must never break the request. */
export async function logAudit(entry: AuditEntry): Promise<void> {
  try {
    await connectDB();
    await AuditLog.create({
      actorId: entry.actorId,
      actorEmail: entry.actorEmail,
      action: entry.action,
      targetType: entry.targetType,
      targetId: entry.targetId,
      details: entry.details,
      ip: entry.ip,
    });
  } catch (error) {
    console.error(
      "[audit] failed to write audit log:",
      error instanceof Error ? error.message : error,
    );
  }
}
