import express from "express";
import type { Application, Request, Response } from "express";
import identityRoutes from "./routes/identity.routes.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { requestLogger } from "./middleware/requestLogger.js";

export function createApp(): Application {
  const app = express();

  // ── Core middleware
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // ── Logging
  if (process.env["NODE_ENV"] !== "test") {
    app.use(requestLogger);
  }

  // ── Health check
  app.get("/health", (_req: Request, res: Response) => {
    res.status(200).json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // ── API Routes
  app.use("/", identityRoutes);

  // ── 404 handler
  app.use((_req: Request, res: Response) => {
    res.status(404).json({ status: "error", message: "Route not found" });
  });

  // ── Global error handler
  app.use(errorHandler);

  return app;
}