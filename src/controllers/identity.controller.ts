import type { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { IdentityService } from "../services/identity.service.js";
import { AppError } from "../utils/AppError.js";

const identifySchema = z
  .object({
    email: z.email("Invalid email format").nullable().optional(),
    phoneNumber: z
      .union([z.string(), z.number()])
      .transform((val) => String(val))
      .nullable()
      .optional(),
  })
  .refine(
    (data) =>
      (data.email !== null && data.email !== undefined) ||
      (data.phoneNumber !== null && data.phoneNumber !== undefined),
    { message: "At least one of email or phoneNumber must be provided" }
  );

export class IdentityController {
  private readonly identityService: IdentityService;

  constructor() {
    this.identityService = new IdentityService();
  }

  identify = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const parseResult = identifySchema.safeParse(req.body ?? {});

      if (!parseResult.success) {
        throw new AppError(
          parseResult.error.issues.map((e: any) => e.message).join(", "),
          400
        );
      }

      const { email, phoneNumber } = parseResult.data;

      const contact = await this.identityService.identify(
        email ?? null,
        phoneNumber ?? null
      );

      res.status(200).json({ contact });
      return;
    } catch (error) {
      next(error);
    }
  };
}