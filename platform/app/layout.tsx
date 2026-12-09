import type { Metadata, Viewport } from "next";
import "@fontsource-variable/fraunces/full.css";
import "@fontsource-variable/fraunces/full-italic.css";
import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/500.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/be-vietnam-pro/700.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "./globals.css";
import { baseUrl } from "@/lib/qr";

export async function generateMetadata(): Promise<Metadata> {
  return {
  metadataBase: new URL(await baseUrl()),
  title: "DứaTex – từ lá dứa đến sợi",
  description: "Hành trình một ki-lô-gam cúi ghép xơ lá dứa: từ ruộng, trạm tách xơ HTX, bông hóa khô đến hồ sơ lô và nhà máy sợi. Kèm bản demo nền tảng số DứaTex OS.",
  manifest: "/manifest.webmanifest",
  openGraph: { images: ["/journey/poster.jpg"] },
  };
}
export const viewport: Viewport = { themeColor: "#0B1F19", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
