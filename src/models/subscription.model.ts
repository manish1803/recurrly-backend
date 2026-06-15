import { prisma } from "../lib/db";
import { Subscription } from "@prisma/client";

export interface CreateSubscriptionInput {
  name: string;
  price: number;
  currency?: string;
  billing: string;
  category?: string;
  paymentMethod?: string | null;
  startDate?: Date;
  renewalDate: Date;
  color?: string;
  serviceKey?: string;
}

export interface UpdateSubscriptionInput {
  name?: string;
  price?: number;
  currency?: string;
  billing?: string;
  category?: string;
  paymentMethod?: string | null;
  startDate?: Date;
  renewalDate?: Date;
  status?: string;
  color?: string;
  serviceKey?: string;
}

export class SubscriptionModel {
  static async getAllByUserId(userId: string): Promise<Subscription[]> {
    return prisma.subscription.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
    });
  }

  static async getActiveByUserId(userId: string): Promise<Subscription[]> {
    return prisma.subscription.findMany({
      where: {
        userId,
        status: "active",
      },
    });
  }

  static async findById(id: string): Promise<Subscription | null> {
    return prisma.subscription.findUnique({
      where: { id },
    });
  }

  static async create(userId: string, data: CreateSubscriptionInput): Promise<Subscription> {
    return prisma.subscription.create({
      data: {
        userId,
        ...data,
      },
    });
  }

  static async update(id: string, data: UpdateSubscriptionInput): Promise<Subscription> {
    return prisma.subscription.update({
      where: { id },
      data,
    });
  }

  static async deleteById(id: string): Promise<Subscription> {
    return prisma.subscription.delete({
      where: { id },
    });
  }

  static async deleteAllByUserId(userId: string): Promise<{ count: number }> {
    return prisma.subscription.deleteMany({
      where: { userId },
    });
  }
}
