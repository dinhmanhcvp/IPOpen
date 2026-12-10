import { NextResponse } from "next/server";
import { getDb } from "@/lib/db/client";
import { bankPackage } from "@/lib/inventory";

export const dynamic = "force-dynamic";
/** Gói chứng từ tồn kho (mẫu) cho ngân hàng – JSON. */
export function GET() {
  return NextResponse.json(bankPackage(getDb()), { headers: { "content-disposition": "inline; filename=duatex-ton-kho.json" } });
}
