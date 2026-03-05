import { Router } from "express";
import { IdentityController } from "../controllers/identity.controller.js";

const router = Router();
const controller = new IdentityController();

/**
 * POST /identify
 * Body: { email?: string, phoneNumber?: string | number }
 */
router.post("/identify", controller.identify);

export default router;