import { Router } from "express";
import { InsightController } from "../controllers/insight.controller";
import { requireAuth } from "../middleware/auth";

const router = Router();

router.use(requireAuth);

router.get("/", InsightController.getInsights);

export default router;
