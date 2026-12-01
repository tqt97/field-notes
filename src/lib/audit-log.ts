import fs from "node:fs/promises";
import path from "node:path";

type AuditEvent = {
  action: string;
  success: boolean;
  slug?: string;
  requestId?: string;
  ip?: string;
  timestamp: string;
};

export async function writeAuditEvent(event: Omit<AuditEvent, "timestamp">) {
  const record = `${JSON.stringify({ ...event, timestamp: new Date().toISOString() })}\n`;
  const webhook = process.env.AUDIT_LOG_URL;
  if (webhook) {
    try {
      const response = await fetch(webhook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: record,
      });
      if (response.ok) return;
      throw new Error(`Audit webhook failed (${response.status})`);
    } catch (error) {
      console.error("audit_webhook_write_failed", error);
    }
  }
  const file = path.join(process.cwd(), ".data", "audit.log");
  try {
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.appendFile(file, record, "utf8");
  } catch (error) {
    console.error("audit_log_write_failed", error);
  }
}
