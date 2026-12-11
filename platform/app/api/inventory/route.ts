import { NextResponse } from "next/server";
import { openDb } from "@/lib/db/client";
import { bankPackage } from "@/lib/inventory";

export const dynamic = "force-dynamic";
/** Gói chứng từ tồn kho (mẫu) cho ngân hàng – JSON. */
export async function GET() {
  return NextResponse.json(bankPackage((await openDb())), { headers: { "content-disposition": "inline; filename=duatex-ton-kho.json" } });
}
