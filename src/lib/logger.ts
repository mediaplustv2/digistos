import { prisma } from "./db";

type Level = "info" | "warn" | "error";

export async function logEvent(
  scope: string,
  level: Level,
  message: string,
  meta?: Record<string, unknown>
) {
  // Console for local visibility
  const line = `[${scope}:${level}] ${message}`;
  if (level === "error") console.error(line, meta ?? "");
  else if (level === "warn") console.warn(line, meta ?? "");
  else console.log(line, meta ?? "");

  try {
    await prisma.eventLog.create({
      data: { scope, level, message, metaJson: meta ? (meta as object) : undefined }
    });
  } catch {
    // Never let logging crash the request.
  }
}
