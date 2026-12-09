// Chạy demo trên mạng LAN để điện thoại quét QR: đặt PUBLIC_BASE_URL = IP LAN của máy.
import os from "node:os";
import { spawn } from "node:child_process";

const port = process.env.PORT || "3000";
const ip = Object.values(os.networkInterfaces()).flat().find((i) => i && i.family === "IPv4" && !i.internal)?.address ?? "localhost";
const base = `http://${ip}:${port}`;
console.log(`\nDứaTex OS: mở ${base} trên máy chiếu; điện thoại cùng Wi-Fi quét QR ở ${base}/lot\n`);
const mode = process.argv.includes("--prod") ? ["start"] : ["dev"];
spawn("npx", ["next", ...mode, "-H", "0.0.0.0", "-p", port], { stdio: "inherit", env: { ...process.env, PUBLIC_BASE_URL: base } });
