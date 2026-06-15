import { Response } from "express";
import { AuthenticatedRequest } from "../middleware/auth";
import { SubscriptionModel } from "../models/subscription.model";
import { InsightView } from "../views/insight.view";

export class InsightController {
  // GET /api/insights
  static async getInsights(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      const userId = req.userId!;
      
      const subscriptions = await SubscriptionModel.getAllByUserId(userId);
      const activeSubs = subscriptions.filter(s => s.status === "active");

      // 1. Calculate Monthly Spend (normalizing Yearly to Monthly)
      let totalMonthlySpend = 0;
      activeSubs.forEach((sub) => {
        if (sub.billing === "Monthly") {
          totalMonthlySpend += sub.price;
        } else if (sub.billing === "Yearly") {
          totalMonthlySpend += sub.price / 12;
        }
      });

      // 2. Build Chart Data (Monthly category-wise spend)
      const categorySpendMap: Record<string, number> = {
        Entertainment: 0,
        "AI Tools": 0,
        "Developer Tools": 0,
        Design: 0,
        Productivity: 0,
        Cloud: 0,
        Music: 0,
        Other: 0,
      };

      activeSubs.forEach((sub) => {
        let monthlyCost = sub.price;
        if (sub.billing === "Yearly") {
          monthlyCost = sub.price / 12;
        }
        
        const cat = sub.category || "Other";
        if (categorySpendMap[cat] !== undefined) {
          categorySpendMap[cat] += monthlyCost;
        } else {
          categorySpendMap[cat] = (categorySpendMap[cat] || 0) + monthlyCost;
        }
      });

      // Format for frontend category consumption
      let chartData = Object.entries(categorySpendMap)
        .map(([category, val]) => ({
          label: category,
          value: parseFloat(val.toFixed(2)),
          highlight: false,
        }))
        .filter((item) => item.value > 0); // Only return categories with active spending

      const hasAnyChartData = chartData.length > 0;

      if (!hasAnyChartData) {
        // Default placeholder categories matching design expectations if user database is empty
        chartData = [
          { label: "Design", value: 77.49, highlight: false },
          { label: "AI Tools", value: 20.00, highlight: false },
          { label: "Dev Tools", value: 9.99, highlight: false },
          { label: "Music", value: 5.99, highlight: false },
          { label: "Entertainment", value: 12.99, highlight: false },
        ];
      }

      // Highlight the category with highest spend
      let maxVal = -1;
      let maxIdx = -1;
      chartData.forEach((item, idx) => {
        if (item.value > maxVal) {
          maxVal = item.value;
          maxIdx = idx;
        }
      });
      if (maxIdx !== -1 && maxVal > 0) {
        chartData[maxIdx].highlight = true;
      }

      // 3. Subscription History Feed (sort all subscriptions by creation/start date)
      const history = subscriptions
        .sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime())
        .slice(0, 5) // Last 5 activities
        .map((sub) => {
          // Format date: e.g. "June 25, 12:00"
          const d = new Date(sub.startDate);
          const month = d.toLocaleString("en-US", { month: "long" });
          const day = d.getDate();
          const hours = String(d.getHours()).padStart(2, "0");
          const minutes = String(d.getMinutes()).padStart(2, "0");
          const formattedDate = `${month} ${day}, ${hours}:${minutes}`;

          return {
            id: sub.id,
            name: sub.name,
            price: sub.price,
            currency: sub.currency,
            date: formattedDate,
            color: sub.color,
            serviceKey: sub.serviceKey,
            status: sub.status,
            billing: sub.billing,
          };
        });

      res.json(InsightView.format({
        totalMonthlySpend: parseFloat(totalMonthlySpend.toFixed(2)),
        chartData,
        history,
      }));
    } catch (error: any) {
      console.error("Error calculating insights:", error);
      res.status(500).json({ error: "Failed to generate insights" });
    }
  }
}
