import { Response } from "express";
import { AuthenticatedRequest } from "../middleware/auth";
import { SubscriptionModel } from "../models/subscription.model";
import { SubscriptionView } from "../views/subscription.view";

export class SubscriptionController {
  // GET /api/subscriptions
  static async getSubscriptions(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.userId!;
      const subscriptions = await SubscriptionModel.getAllByUserId(userId);
      res.json(SubscriptionView.formatList(subscriptions));
    } catch (error: any) {
      console.error("Error fetching subscriptions:", error);
      res.status(500).json({ error: "Failed to fetch subscriptions" });
    }
  }

  // GET /api/subscriptions/upcoming
  static async getUpcomingSubscriptions(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.userId!;
      const now = new Date();

      const subscriptions = await SubscriptionModel.getActiveByUserId(userId);

      const upcoming = subscriptions.map((sub) => {
        const renewalDate = new Date(sub.renewalDate);
        const diffTime = renewalDate.getTime() - now.getTime();
        const daysLeft = Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));

        return {
          id: sub.id,
          name: sub.name,
          price: sub.price,
          currency: sub.currency,
          daysLeft,
          renewalDate: sub.renewalDate,
          serviceKey: sub.serviceKey,
          color: sub.color,
        };
      });

      upcoming.sort((a, b) => a.daysLeft - b.daysLeft);
      
      // Filter renewals happening in next 7 days for dashboard preview
      const filteredUpcoming = upcoming.filter((sub) => sub.daysLeft < 7);

      res.json(SubscriptionView.formatUpcomingList(filteredUpcoming));
    } catch (error: any) {
      console.error("Error fetching upcoming subscriptions:", error);
      res.status(500).json({ error: "Failed to fetch upcoming subscriptions" });
    }
  }

  // POST /api/subscriptions
  static async createSubscription(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.userId!;
      const {
        name,
        price,
        currency = "USD",
        billing,
        category = "Other",
        paymentMethod,
        startDate,
        color = "#f6eecf",
        serviceKey = "other",
      } = req.body;

      if (!name || !price || !billing) {
        res.status(400).json({ error: "Name, price, and billing are required" });
        return;
      }

      const parsedPrice = parseFloat(price);
      if (isNaN(parsedPrice) || parsedPrice <= 0) {
        res.status(400).json({ error: "Price must be a valid number greater than 0" });
        return;
      }

      let start = new Date();
      if (startDate) {
        const parsedDate = new Date(startDate);
        if (!isNaN(parsedDate.getTime())) {
          start = parsedDate;
        } else {
          res.status(400).json({ error: "Invalid startDate format" });
          return;
        }
      }

      // Auto-calculate renewal date based on billing frequency
      const renewal = new Date(start);
      if (billing === "Monthly") {
        renewal.setMonth(renewal.getMonth() + 1);
      } else if (billing === "Yearly") {
        renewal.setFullYear(renewal.getFullYear() + 1);
      } else {
        renewal.setMonth(renewal.getMonth() + 1);
      }

      const subscription = await SubscriptionModel.create(userId, {
        name: name.trim(),
        price: parsedPrice,
        currency,
        billing,
        category,
        paymentMethod: paymentMethod || null,
        startDate: start,
        renewalDate: renewal,
        color,
        serviceKey,
      });

      res.status(201).json(SubscriptionView.format(subscription));
    } catch (error: any) {
      console.error("Error creating subscription:", error);
      res.status(500).json({ error: "Failed to create subscription" });
    }
  }

  // PATCH /api/subscriptions/:id
  static async updateSubscription(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.userId!;
      const { id } = req.params;

      const existing = await SubscriptionModel.findById(id);
      if (!existing) {
        res.status(404).json({ error: "Subscription not found" });
        return;
      }

      if (existing.userId !== userId) {
        res.status(403).json({ error: "Forbidden: You do not own this subscription" });
        return;
      }

      const {
        name,
        price,
        currency,
        billing,
        category,
        paymentMethod,
        startDate,
        status,
        color,
        serviceKey,
      } = req.body;

      const updateData: any = {};
      if (name !== undefined) updateData.name = name.trim();
      if (price !== undefined) {
        const parsedPrice = parseFloat(price);
        if (isNaN(parsedPrice) || parsedPrice <= 0) {
          res.status(400).json({ error: "Price must be a valid number greater than 0" });
          return;
        }
        updateData.price = parsedPrice;
      }
      if (currency !== undefined) updateData.currency = currency;
      if (billing !== undefined) updateData.billing = billing;
      if (category !== undefined) updateData.category = category;
      if (paymentMethod !== undefined) updateData.paymentMethod = paymentMethod || null;
      if (status !== undefined) {
        if (!["active", "paused", "cancelled"].includes(status)) {
          res.status(400).json({ error: "Invalid status" });
          return;
        }
        updateData.status = status;
      }
      if (color !== undefined) updateData.color = color;
      if (serviceKey !== undefined) updateData.serviceKey = serviceKey;

      if (startDate !== undefined || billing !== undefined) {
        let start = existing.startDate;
        if (startDate !== undefined) {
          const parsedDate = new Date(startDate);
          if (!isNaN(parsedDate.getTime())) {
            start = parsedDate;
          } else {
            res.status(400).json({ error: "Invalid startDate format" });
            return;
          }
          updateData.startDate = start;
        }

        const billFreq = billing ?? existing.billing;
        const renewal = new Date(start);
        if (billFreq === "Monthly") {
          renewal.setMonth(renewal.getMonth() + 1);
        } else if (billFreq === "Yearly") {
          renewal.setFullYear(renewal.getFullYear() + 1);
        }
        updateData.renewalDate = renewal;
      }

      const updated = await SubscriptionModel.update(id, updateData);
      res.json(SubscriptionView.format(updated));
    } catch (error: any) {
      console.error("Error updating subscription:", error);
      res.status(500).json({ error: "Failed to update subscription" });
    }
  }

  // DELETE /api/subscriptions
  static async clearSubscriptions(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.userId!;
      const { count } = await SubscriptionModel.deleteAllByUserId(userId);
      res.json({ success: true, message: `${count} subscriptions deleted successfully` });
    } catch (error: any) {
      console.error("Error clearing subscriptions:", error);
      res.status(500).json({ error: "Failed to clear subscriptions" });
    }
  }

  // DELETE /api/subscriptions/:id
  static async deleteSubscription(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.userId!;
      const { id } = req.params;

      const existing = await SubscriptionModel.findById(id);
      if (!existing) {
        res.status(404).json({ error: "Subscription not found" });
        return;
      }

      if (existing.userId !== userId) {
        res.status(403).json({ error: "Forbidden: You do not own this subscription" });
        return;
      }

      await SubscriptionModel.deleteById(id);
      res.json({ success: true, message: "Subscription deleted successfully" });
    } catch (error: any) {
      console.error("Error deleting subscription:", error);
      res.status(500).json({ error: "Failed to delete subscription" });
    }
  }
}
