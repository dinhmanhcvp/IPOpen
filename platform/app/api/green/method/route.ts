import { getDb } from "@/lib/db/client";
import { methodDocument } from "@/lib/green";

export const dynamic = "force-dynamic";
export function GET() {
  return Response.json(methodDocument(getDb()));
}
