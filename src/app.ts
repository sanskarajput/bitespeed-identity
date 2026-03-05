import express from "express";
import type { Application, Request, Response } from "express";

export function createApp(): Application {
  const app = express();

  // ── Core middleware
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // ── Health check
  app.get("/health", (_req: Request, res: Response) => {
    res.status(200).json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // ── 404 handler
  app.use((_req: Request, res: Response) => {
    res.status(404).json({ status: "error", message: "Route not found" });
  });

  return app;
}