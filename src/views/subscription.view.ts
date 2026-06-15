import { Subscription } from "@prisma/client";

export class SubscriptionView {
  // Format single subscription
  static format(sub: Subscription) {
    return {
      id: sub.id,
      name: sub.name,
      price: sub.price,
      currency: sub.currency,
      billing: sub.billing,
      category: sub.category,
      paymentMethod: sub.paymentMethod,
      status: sub.status,
      startDate: sub.startDate.toISOString(),
      renewalDate: sub.renewalDate.toISOString(),
      color: sub.color,
      serviceKey: sub.serviceKey,
      createdAt: sub.createdAt.toISOString(),
      updatedAt: sub.updatedAt.toISOString(),
    };
  }

  // Format subscription list
  static formatList(subs: Subscription[]) {
    return subs.map(sub => this.format(sub));
  }

  // Format upcoming renewals
  static formatUpcomingList(upcoming: Array<{
    id: string;
    name: string;
    price: number;
    currency: string;
    daysLeft: number;
    renewalDate: Date;
    serviceKey: string;
    color: string;
  }>) {
    return upcoming.map(sub => ({
      id: sub.id,
      name: sub.name,
      price: sub.price,
      currency: sub.currency,
      daysLeft: sub.daysLeft,
      renewalDate: sub.renewalDate.toISOString(),
      serviceKey: sub.serviceKey,
      color: sub.color,
    }));
  }
}
