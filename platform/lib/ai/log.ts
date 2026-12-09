import type { DB } from "../db/client";
import type { ToolCall } from "./tools";

/** Ghi nhật ký AI (bảng append-only). Không ghi dữ liệu cá nhân: đầu vào đã qua cleanQuestion, công cụ không trả PII. */
export function logInteraction(db: DB, e: { feature: string; mode: string; actor: string; input: string; tools: ToolCall[]; output: string; ms: number }): number {
  const r = db.prepare("INSERT INTO ai_interaction (ts,feature,mode,actor,input,tools,output,ms) VALUES (?,?,?,?,?,?,?,?)")
    .run(new Date().toISOString(), e.feature, e.mode, e.actor, e.input, JSON.stringify(e.tools.map((t) => ({ name: t.name, input: t.input, ok: t.ok }))), e.output, Math.round(e.ms));
  return Number(r.lastInsertRowid);
}

export function recentInteractions(db: DB, limit = 30) {
  return db.prepare("SELECT id,ts,feature,mode,actor,input,tools,output,ms FROM ai_interaction ORDER BY id DESC LIMIT ?").all(limit) as
    { id: number; ts: string; feature: string; mode: string; actor: string; input: string; tools: string; output: string; ms: number }[];
}
