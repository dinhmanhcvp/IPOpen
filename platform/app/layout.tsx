import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DứaTex OS – bản demo",
  description: "Nền tảng số theo lô cho cúi ghép xơ lá dứa – dữ liệu mô phỏng",
  manifest: "/manifest.webmanifest",
};
export const viewport: Viewport = { themeColor: "#12352B", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
