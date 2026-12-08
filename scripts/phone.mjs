// Запускает сайт так, чтобы его можно было открыть с телефона в той же Wi‑Fi сети.
//   npm run phone      — продакшен-сборка (быстро и стабильно)
//   npm run dev:phone  — режим разработки с автообновлением
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import os from "node:os";

const require = createRequire(import.meta.url);
const dev = process.argv.includes("--dev");
const port = process.env.PORT || "3000";

/** Локальные IPv4-адреса компьютера (Wi‑Fi / Ethernet), без виртуальных адаптеров. */
function lanAddresses() {
  const skip = /(vEthernet|VirtualBox|VMware|docker|br-|veth|utun|awdl|llw|Hyper-V|WSL)/i;
  return Object.entries(os.networkInterfaces())
    .filter(([name]) => !skip.test(name))
    .flatMap(([, list]) => list ?? [])
    .filter((a) => a.family === "IPv4" && !a.internal)
    .map((a) => a.address);
}

const ips = lanAddresses();
const nextBin = require.resolve("next/dist/bin/next");
const child = spawn(process.execPath, [nextBin, dev ? "dev" : "start", "-H", "0.0.0.0", "-p", port], {
  stdio: ["inherit", "pipe", "inherit"],
});

let shown = false;
child.stdout.on("data", (buf) => {
  process.stdout.write(buf);
  if (shown || !/ready|Ready|started|Local:/i.test(buf.toString())) return;
  shown = true;
  console.log("\n📱 Откройте на телефоне (телефон и компьютер должны быть в одной Wi‑Fi сети):\n");
  if (ips.length === 0) console.log("   Не нашёл адрес в локальной сети. Проверьте, что компьютер подключён к Wi‑Fi.");
  for (const ip of ips) console.log(`   http://${ip}:${port}`);
  if (ips[0]) {
    console.log("\n   Или наведите камеру телефона на QR-код:\n");
    require("qrcode-terminal").generate(`http://${ips[0]}:${port}`, { small: true });
  }
  console.log("\n   Не открывается? Разрешите Node.js в брандмауэре (Windows спросит при первом запуске).\n");
});

for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => child.kill(sig));
child.on("exit", (code) => process.exit(code ?? 0));
