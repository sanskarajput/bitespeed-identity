import 'dotenv/config'
import { createApp } from "./app.js";

const PORT = parseInt(process.env["PORT"] ?? "3000", 10);

async function bootstrap(): Promise<void> {

  const app = createApp();

  const server = app.listen(PORT, () => {
    console.log(
      `[Server] Running in ${process.env["NODE_ENV"] ?? "development"} mode on port ${PORT}`
    );
  });

  // ── Graceful shutdown ────────────────────────────────────────────────────────
  const shutdown = async (signal: string): Promise<void> => {
    console.log(`\n[Server] Received ${signal}. Shutting down gracefully...`);
  };

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));

  process.on("uncaughtException", (error) => {
    console.error("[Process] Uncaught exception:", error);
    process.exit(1);
  });

  process.on("unhandledRejection", (reason) => {
    console.error("[Process] Unhandled rejection:", reason);
    process.exit(1);
  });
}

bootstrap();