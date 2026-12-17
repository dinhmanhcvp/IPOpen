// Chạy demo trên mạng LAN để điện thoại quét QR: đặt PUBLIC_BASE_URL = IP LAN của máy.
import os from "node:os";
import { spawn } from "node:child_process";
import { createRequire } from "node:module";

const port = process.env.PORT || "3000";
const ip = Object.values(os.networkInterfaces()).flat().find((i) => i && i.family === "IPv4" && !i.internal)?.address ?? "localhost";
const base = `http://${ip}:${port}`;
console.log(`\nDứaTex OS: mở ${base} trên máy chiếu; điện thoại cùng Wi-Fi quét QR ở ${base}/lot\n`);
const mode = process.argv.includes("--prod") ? ["start"] : ["dev"];
// gọi thẳng bin của next: spawn("npx") không chạy trên Windows
spawn(process.execPath, [createRequire(import.meta.url).resolve("next/dist/bin/next"), ...mode, "-H", "0.0.0.0", "-p", port], { stdio: "inherit", env: { ...process.env, PUBLIC_BASE_URL: base } });
