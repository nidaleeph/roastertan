"use client";

import { Card } from "@/components/ui/card";
import { motion } from "framer-motion";

type LoyaltyProgressProps = {
  progress: {
    totalOrders: number;
    ordersUntilDiscount: number;
    nextMilestone: number;
    consecutiveDays: number;
    streakTarget: number;
  };
};

export function LoyaltyProgress({ progress }: LoyaltyProgressProps) {
  const discountPercent = ((progress.nextMilestone - progress.ordersUntilDiscount) / progress.nextMilestone) * 100;
  const streakPercent = (progress.consecutiveDays / progress.streakTarget) * 100;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <Card className="p-6">
        <h3 className="font-heading font-bold text-lg mb-2">Order Milestone</h3>
        <p className="text-sm text-muted mb-3">
          {progress.ordersUntilDiscount} order{progress.ordersUntilDiscount !== 1 ? "s" : ""} until your next 10% discount
        </p>
        <div className="w-full bg-border rounded-full h-4 overflow-hidden">
          <motion.div
            className="h-full bg-gradient-to-r from-primary to-secondary rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${discountPercent}%` }}
            transition={{ duration: 1, ease: "easeOut" }}
          />
        </div>
        <p className="text-xs text-muted mt-2">
          {progress.totalOrders} total orders • Next milestone: {progress.nextMilestone}
        </p>
      </Card>

      <Card className="p-6">
        <h3 className="font-heading font-bold text-lg mb-2">Daily Streak 🔥</h3>
        <p className="text-sm text-muted mb-3">
          {progress.consecutiveDays}/{progress.streakTarget} consecutive days — {progress.streakTarget - progress.consecutiveDays} more for a free meal!
        </p>
        <div className="flex gap-1">
          {Array.from({ length: progress.streakTarget }, (_, i) => (
            <motion.div
              key={i}
              className={`flex-1 h-8 rounded-lg ${i < progress.consecutiveDays ? "bg-accent" : "bg-border"}`}
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: i * 0.1 }}
            />
          ))}
        </div>
      </Card>
    </div>
  );
}
