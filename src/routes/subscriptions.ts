import { Router } from "express";
import { SubscriptionController } from "../controllers/subscription.controller";
import { requireAuth } from "../middleware/auth";

const router = Router();

// Apply auth middleware to all subscription routes
router.use(requireAuth);

router.get("/", SubscriptionController.getSubscriptions);
router.get("/upcoming", SubscriptionController.getUpcomingSubscriptions);
router.post("/", SubscriptionController.createSubscription);
router.patch("/:id", SubscriptionController.updateSubscription);
router.delete("/", SubscriptionController.clearSubscriptions);
router.delete("/:id", SubscriptionController.deleteSubscription);

export default router;
