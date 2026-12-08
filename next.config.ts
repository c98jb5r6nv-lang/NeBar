import type { NextConfig } from "next";
import os from "node:os";

// В режиме разработки Next.js пускает только запросы с localhost.
// Разрешаем адреса этого компьютера в локальной сети, чтобы сайт открывался с телефона.
const lanIps = Object.values(os.networkInterfaces())
  .flatMap((list) => list ?? [])
  .filter((a) => a.family === "IPv4" && !a.internal)
  .map((a) => a.address);

const nextConfig: NextConfig = {
  reactStrictMode: true,
  allowedDevOrigins: lanIps,
  agentRules: false,
};

export default nextConfig;
