import { Journey } from "@/components/journey/Journey";
import { openDb } from "@/lib/db/client";
import { journeyData } from "@/lib/journey";
import { hubData } from "@/lib/hub";
import { baseUrl } from "@/lib/qr";
import { meta } from "@/lib/db/queries";

export const dynamic = "force-dynamic";

export default async function Home() {
  const db = await openDb();
  const qrUrl = `${await baseUrl()}/lot/${meta(db).hero_can}`;
  return <Journey d={journeyData(db, qrUrl)} hub={hubData(db)} />;
}
