import { NextResponse } from "next/server";
import { z } from "zod";
import {
  ensureSchema,
  getPool,
  insertMessage,
  listRecentMessages,
  updateMessageStatus,
} from "@/lib/db";
import {
  inMemoryInsert,
  inMemoryList,
  inMemoryUpdateStatus,
} from "@/lib/inMemoryStore";
import { dispatchMessage } from "@/lib/messenger";

const baseSchema = z.object({
  kind: z.enum(["email", "sms"]).default("email"),
  recipient: z.string().min(3, "Recipient is required"),
  body: z.string().min(1, "Message body is required"),
  subject: z.string().optional(),
});

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const phoneRegex = /^\+?[1-9]\d{7,14}$/;

const messageSchema = baseSchema.superRefine((data, ctx) => {
  if (data.kind === "email") {
    if (!data.subject || data.subject.trim().length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Subject is required for email",
        path: ["subject"],
      });
    }

    if (!emailRegex.test(data.recipient)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Recipient must be a valid email address",
        path: ["recipient"],
      });
    }
  } else if (!phoneRegex.test(data.recipient)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message:
        "Recipient must be an international phone number (e.g. +15551234567)",
      path: ["recipient"],
    });
  }
});

const validatePayload = (payload: unknown) => messageSchema.parse(payload);

export const runtime = "nodejs";

export async function POST(request: Request) {
  let parsed;
  try {
    const payload = await request.json();
    parsed = validatePayload(payload);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid payload", issues: error.issues },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: "Malformed JSON payload" },
      { status: 400 }
    );
  }

  await ensureSchema();
  const pool = await getPool();
  const useFallback = !pool;

  const record = useFallback
    ? inMemoryInsert({
        kind: parsed.kind,
        recipient: parsed.recipient,
        subject: parsed.kind === "email" ? parsed.subject ?? null : null,
        body: parsed.body,
      })
    : await insertMessage({
        kind: parsed.kind,
        recipient: parsed.recipient,
        subject: parsed.kind === "email" ? parsed.subject ?? null : null,
        body: parsed.body,
      });

  try {
    const result = await dispatchMessage(
      parsed.kind === "email"
        ? {
            kind: "email",
            recipient: parsed.recipient,
            subject: parsed.subject ?? "",
            body: parsed.body,
          }
        : {
            kind: "sms",
            recipient: parsed.recipient,
            body: parsed.body,
          }
    );

    if (useFallback) {
      inMemoryUpdateStatus(record.id, "sent");
    } else {
      await updateMessageStatus(record.id, "sent");
    }

    return NextResponse.json({
      message: "Message processed successfully",
      detail: result.detail,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to dispatch message";

    if (useFallback) {
      inMemoryUpdateStatus(record.id, "failed", message);
    } else {
      await updateMessageStatus(record.id, "failed", message);
    }

    return NextResponse.json(
      {
        error: "Unable to dispatch message",
        detail: message,
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  await ensureSchema();
  const pool = await getPool();
  const useFallback = !pool;

  const messages = useFallback
    ? inMemoryList()
    : await listRecentMessages(20);

  return NextResponse.json({
    source: useFallback ? "memory" : "mysql",
    messages,
  });
}
