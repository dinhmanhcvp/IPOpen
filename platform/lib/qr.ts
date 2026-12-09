import QRCode from "qrcode";
import { headers } from "next/headers";

export async function qrSvg(text: string, size = 200) {
  return QRCode.toString(text, { type: "svg", margin: 1, width: size, color: { dark: "#12352B", light: "#FFFFFF" } });
}
/** URL gốc để in QR: PUBLIC_BASE_URL nếu có (IP LAN khi trình diễn), không thì lấy từ request. */
export async function baseUrl() {
  if (process.env.PUBLIC_BASE_URL) return process.env.PUBLIC_BASE_URL.replace(/\/$/, "");
  const h = await headers();
  return `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
}
