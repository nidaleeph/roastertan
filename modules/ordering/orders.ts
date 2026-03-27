import { canTransitionStatus } from "@/modules/payment/verification";
import QRCode from "qrcode";

export async function createOrder(data: {
  userId: string;
  items: { dishId: string; quantity: number }[];
  paymentMethod: "GCASH" | "CASH_ON_PICKUP";
  pickupTime: Date;
  screenshotUrl?: string;
  isAdvanceOrder?: boolean;
  voucherCode?: string;
}) {
  const { prisma } = await import("@/lib/prisma");
  const { generateOrderNumber } = await import("@/lib/utils");
  const { triggerNewOrder } = await import("@/modules/notifications/pusher");

  const dishes = await prisma.dish.findMany({
    where: { id: { in: data.items.map((i) => i.dishId) } },
  });

  const dishMap = new Map(dishes.map((d) => [d.id, d]));

  let totalPrice = 0;
  const orderItems = data.items.map((item) => {
    const dish = dishMap.get(item.dishId);
    if (!dish) throw new Error(`Dish ${item.dishId} not found`);
    const unitPrice = Number(dish.price);
    totalPrice += unitPrice * item.quantity;
    return { dishId: item.dishId, quantity: item.quantity, unitPrice };
  });

  let discountApplied = 0;
  let voucherId: string | null = null;

  if (data.voucherCode) {
    const { getVoucherByCode, isVoucherValid, calculateDiscount, redeemVoucher } = await import("@/modules/loyalty/vouchers");
    const voucher = await getVoucherByCode(data.voucherCode);
    if (voucher && isVoucherValid(voucher)) {
      if (!voucher.userId || voucher.userId === data.userId) {
        discountApplied = calculateDiscount(
          { discountPercent: voucher.discountPercent, discountAmount: voucher.discountAmount ? Number(voucher.discountAmount) : null, freeMeal: voucher.freeMeal },
          totalPrice,
        );
        voucherId = voucher.id;
        await redeemVoucher(voucher.id);
      }
    }
  }

  const orderNumber = generateOrderNumber();
  const qrCode = await QRCode.toDataURL(orderNumber);

  const order = await prisma.order.create({
    data: {
      userId: data.userId,
      orderNumber,
      qrCode,
      totalPrice: totalPrice - discountApplied,
      discountApplied: discountApplied > 0 ? discountApplied : null,
      voucherId,
      status: data.paymentMethod === "CASH_ON_PICKUP" ? "PREPARING" : "PENDING",
      paymentMethod: data.paymentMethod,
      paymentStatus: "PENDING",
      screenshotUrl: data.screenshotUrl,
      pickupTime: data.pickupTime,
      isAdvanceOrder: data.isAdvanceOrder ?? false,
      orderItems: { create: orderItems },
    },
    include: { orderItems: { include: { dish: true } } },
  });

  // Update menu schedule order counts
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (const item of data.items) {
    await prisma.menuSchedule.updateMany({
      where: { dishId: item.dishId, date: today },
      data: { orderCount: { increment: item.quantity } },
    });
  }

  await triggerNewOrder({
    id: order.id,
    orderNumber: order.orderNumber,
    totalPrice: Number(order.totalPrice),
  });

  const { inngest } = await import("@/inngest/client");
  const orderUser = await prisma.user.findUnique({ where: { id: data.userId } });
  if (orderUser) {
    await inngest.send({
      name: "order/created",
      data: {
        orderId: order.id, userId: data.userId, userEmail: orderUser.email,
        userName: orderUser.name, orderNumber: order.orderNumber,
        items: orderItems.map((i) => ({
          name: dishMap.get(i.dishId)?.name ?? "Unknown",
          quantity: i.quantity, unitPrice: i.unitPrice,
        })),
        totalPrice: Number(order.totalPrice), paymentMethod: data.paymentMethod,
        pickupTime: data.pickupTime.toISOString(),
      },
    });
  }

  return order;
}

export async function getOrderById(id: string) {
  const { prisma } = await import("@/lib/prisma");
  return prisma.order.findUnique({
    where: { id },
    include: {
      orderItems: { include: { dish: true } },
      user: { select: { name: true, email: true, phone: true } },
    },
  });
}

export async function getOrdersByUserId(userId: string) {
  const { prisma } = await import("@/lib/prisma");
  return prisma.order.findMany({
    where: { userId },
    include: { orderItems: { include: { dish: true } } },
    orderBy: { createdAt: "desc" },
  });
}

export async function getAllOrders() {
  const { prisma } = await import("@/lib/prisma");
  return prisma.order.findMany({
    include: {
      orderItems: { include: { dish: true } },
      user: { select: { name: true, email: true, phone: true } },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function updateOrderStatus(orderId: string, newStatus: string) {
  const { prisma } = await import("@/lib/prisma");
  const { triggerOrderUpdate } = await import("@/modules/notifications/pusher");

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) throw new Error("Order not found");

  if (!canTransitionStatus(order.status, newStatus)) {
    throw new Error(`Cannot transition from ${order.status} to ${newStatus}`);
  }

  const updated = await prisma.order.update({
    where: { id: orderId },
    data: { status: newStatus as any },
  });

  await triggerOrderUpdate(orderId, newStatus);

  if (newStatus === "READY" || newStatus === "CANCELLED") {
    const { inngest } = await import("@/inngest/client");
    const orderWithUser = await prisma.order.findUnique({
      where: { id: orderId },
      include: { user: true },
    });
    if (orderWithUser) {
      if (newStatus === "READY") {
        await inngest.send({
          name: "order/ready",
          data: {
            orderId, userId: orderWithUser.userId, userEmail: orderWithUser.user.email,
            userName: orderWithUser.user.name, orderNumber: orderWithUser.orderNumber,
          },
        });
      } else if (newStatus === "CANCELLED") {
        await inngest.send({
          name: "order/cancelled",
          data: {
            orderId, userId: orderWithUser.userId, userEmail: orderWithUser.user.email,
            userName: orderWithUser.user.name, orderNumber: orderWithUser.orderNumber,
            reason: orderWithUser.cancellationReason,
          },
        });
      }
    }
  }

  if (newStatus === "COMPLETED") {
    const { inngest } = await import("@/inngest/client");
    const orderWithDetails = await prisma.order.findUnique({
      where: { id: orderId },
      include: { user: true, orderItems: { include: { dish: true } } },
    });
    if (orderWithDetails) {
      await inngest.send({
        name: "order/completed",
        data: {
          orderId, userId: orderWithDetails.userId, userEmail: orderWithDetails.user.email,
          userName: orderWithDetails.user.name,
          dishNames: orderWithDetails.orderItems.map((i) => i.dish.name),
        },
      });
    }
  }

  return updated;
}

export async function verifyPayment(orderId: string) {
  const { prisma } = await import("@/lib/prisma");
  return prisma.order.update({
    where: { id: orderId },
    data: { paymentStatus: "VERIFIED" },
  });
}

export async function getOrderByOrderNumber(orderNumber: string) {
  const { prisma } = await import("@/lib/prisma");
  return prisma.order.findUnique({
    where: { orderNumber },
    include: {
      orderItems: { include: { dish: true } },
      user: { select: { name: true, email: true, phone: true } },
    },
  });
}
