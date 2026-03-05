import 'dotenv/config'
import { createApp } from "./app.js";
import prisma from "./utils/prismaClient.js";

const PORT = parseInt(process.env["PORT"] ?? "3000", 10);

async function bootstrap(): Promise<void> {
  // Verify database connectivity before accepting traffic
  try {
    await prisma.$connect();
    console.log("[Database] Connected successfully");
  } catch (error) {
    console.error("[Database] Connection failed:", error);
    process.exit(1);
  }

  const app = createApp();

  const server = app.listen(PORT, () => {
    console.log(
      `[Server] Running in ${process.env["NODE_ENV"] ?? "development"} mode on port ${PORT}`
    );
  });

  // ── Graceful shutdown ────────────────────────────────────────────────────────
  const shutdown = async (signal: string): Promise<void> => {
    console.log(`\n[Server] Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      await prisma.$disconnect();
      console.log("[Database] Disconnected. Bye!");
      process.exit(0);
    });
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