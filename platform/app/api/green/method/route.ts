import { openDb } from "@/lib/db/client";
import { methodDocument } from "@/lib/green";

export const dynamic = "force-dynamic";
export async function GET() {
  return Response.json(methodDocument((await openDb())));
}
