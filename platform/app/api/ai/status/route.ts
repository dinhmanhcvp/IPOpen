import { aiMode, AI_MODEL, MODE_LABEL } from "@/lib/ai/config";
export const dynamic = "force-dynamic";
export function GET() {
  const mode = aiMode();
  return Response.json({ mode, label: MODE_LABEL[mode], model: mode === "live" ? AI_MODEL : null });
}
