import type { Request, Response, NextFunction } from "express";
import { AppError } from "../utils/AppError.js";

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      status: "error",
      message: err.message,
    });
    return;
  }

  // Prisma known errors
  if (err.constructor.name === "PrismaClientKnownRequestError") {
    res.status(400).json({
      status: "error",
      message: "Database constraint violation",
    });
    return;
  }

  // Unexpected errors
  console.error("[Unhandled Error]", err);
  res.status(500).json({
    status: "error",
    message:
      process.env["NODE_ENV"] === "production"
        ? "Internal server error"
        : err.message,
  });
}