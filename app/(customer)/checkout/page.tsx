"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { useCart } from "@/components/cart/cart-provider";
import { CartItemRow } from "@/components/cart/cart-item";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { GCashQRDisplay } from "@/components/payment/gcash-qr-display";
import { ScreenshotUpload } from "@/components/payment/screenshot-upload";
import { CashPickupSelect } from "@/components/payment/cash-pickup-select";
import { formatCurrency } from "@/lib/utils";
import { Input } from "@/components/ui/input";

type PaymentMethod = "GCASH" | "CASH_ON_PICKUP";

export default function CheckoutPage() {
  const router = useRouter();
  const { items, total, updateItemQuantity, removeItem, clearCart } = useCart();
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("GCASH");
  const [screenshotUrl, setScreenshotUrl] = useState<string | null>(null);
  const [placing, setPlacing] = useState(false);
  const [voucherCode, setVoucherCode] = useState("");
  const [appliedVoucher, setAppliedVoucher] = useState<any>(null);
  const [applyingVoucher, setApplyingVoucher] = useState(false);
  const [pickupDate, setPickupDate] = useState<string>(new Date().toISOString().split("T")[0]);

  if (items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <p className="text-5xl mb-4">🛒</p>
        <h1 className="font-heading font-bold text-2xl mb-2">Your cart is empty</h1>
        <p className="text-muted mb-6">Add some items from the menu to get started.</p>
        <Button onClick={() => router.push("/menu")}>Browse Menu</Button>
      </div>
    );
  }

  async function handleApplyVoucher() {
    if (!voucherCode.trim()) return;
    setApplyingVoucher(true);
    try {
      const res = await fetch(`/api/vouchers/${voucherCode}`);
      if (!res.ok) { const err = await res.json(); throw new Error(err.error); }
      const voucher = await res.json();
      setAppliedVoucher(voucher);
      toast.success("Voucher applied!");
    } catch (error: any) {
      toast.error(error.message ?? "Invalid voucher");
      setAppliedVoucher(null);
    } finally {
      setApplyingVoucher(false);
    }
  }

  async function handlePlaceOrder() {
    if (paymentMethod === "GCASH" && !screenshotUrl) {
      toast.error("Please upload your GCash payment screenshot.");
      return;
    }

    setPlacing(true);
    try {
      const today = new Date().toISOString().split("T")[0];
      const pickupTime = new Date(pickupDate);
      if (pickupDate === today) {
        pickupTime.setMinutes(pickupTime.getMinutes() + 30);
      } else {
        pickupTime.setHours(12, 0, 0, 0);
      }

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((i) => ({ dishId: i.dishId, quantity: i.quantity })),
          paymentMethod,
          pickupTime: pickupTime.toISOString(),
          screenshotUrl: screenshotUrl ?? undefined,
          voucherCode: appliedVoucher ? voucherCode : undefined,
          isAdvanceOrder: pickupDate !== today,
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "Failed to place order");
      }

      const order = await res.json();
      clearCart();
      toast.success("Order placed successfully!");
      router.push(`/orders/${order.id}`);
    } catch (err: any) {
      toast.error(err.message ?? "Something went wrong");
    } finally {
      setPlacing(false);
    }
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <h1 className="font-heading font-bold text-3xl mb-8">Checkout</h1>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        {/* Left: Payment */}
        <div className="flex flex-col gap-6">
          {/* Pickup Date Selection */}
          <Card>
            <h2 className="font-heading font-semibold text-lg mb-4">Pickup Date</h2>
            <input
              type="date"
              value={pickupDate}
              min={new Date().toISOString().split("T")[0]}
              onChange={(e) => setPickupDate(e.target.value)}
              className="w-full rounded-xl border border-border bg-surface px-4 py-2.5 text-sm outline-none focus:border-primary"
            />
            {pickupDate !== new Date().toISOString().split("T")[0] && (
              <p className="text-xs text-muted mt-2">Advance order — pickup scheduled for noon on the selected date.</p>
            )}
          </Card>

          {/* Payment Method Selection */}
          <Card>
            <h2 className="font-heading font-semibold text-lg mb-4">Payment Method</h2>
            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={() => setPaymentMethod("GCASH")}
                className={`w-full flex items-center gap-4 rounded-2xl border-2 p-4 transition-all text-left ${
                  paymentMethod === "GCASH"
                    ? "border-primary bg-primary/5"
                    : "border-border bg-surface hover:border-primary/40"
                }`}
              >
                <div
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition-colors ${
                    paymentMethod === "GCASH" ? "border-primary bg-primary" : "border-border"
                  }`}
                >
                  {paymentMethod === "GCASH" && (
                    <svg className="h-3 w-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </div>
                <div>
                  <p className="font-semibold text-foreground">GCash</p>
                  <p className="text-sm text-muted">Pay via GCash QR or number</p>
                </div>
              </button>

              <CashPickupSelect
                selected={paymentMethod === "CASH_ON_PICKUP"}
                onSelect={() => setPaymentMethod("CASH_ON_PICKUP")}
              />
            </div>
          </Card>

          {/* GCash Details */}
          {paymentMethod === "GCASH" && (
            <Card>
              <h2 className="font-heading font-semibold text-lg mb-4">GCash Payment</h2>
              <GCashQRDisplay />
              <div className="mt-4">
                <ScreenshotUpload onUpload={(url) => setScreenshotUrl(url)} />
              </div>
            </Card>
          )}
        </div>

        {/* Right: Order Summary */}
        <div className="flex flex-col gap-6">
          <Card>
            <h2 className="font-heading font-semibold text-lg mb-4">Order Summary</h2>
            <div className="flex flex-col">
              {items.map((item) => (
                <CartItemRow
                  key={item.dishId}
                  item={item}
                  onUpdateQuantity={(qty) => updateItemQuantity(item.dishId, qty)}
                  onRemove={() => removeItem(item.dishId)}
                />
              ))}
            </div>
            <div className="mt-4 pt-4 border-t border-border flex items-center justify-between">
              <span className="font-semibold">Subtotal</span>
              <span className="font-semibold">{formatCurrency(total)}</span>
            </div>
            {appliedVoucher && (
              <div className="flex items-center justify-between text-accent">
                <span className="text-sm">Voucher discount</span>
                <span className="font-semibold text-sm">
                  -{formatCurrency(
                    appliedVoucher.freeMeal
                      ? total
                      : appliedVoucher.discountPercent
                        ? Math.round(total * appliedVoucher.discountPercent / 100)
                        : appliedVoucher.discountAmount ?? 0
                  )}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between pt-2 border-t border-border">
              <span className="font-bold">Total</span>
              <span className="font-bold text-lg text-primary">
                {formatCurrency(
                  appliedVoucher
                    ? Math.max(0, total - (
                        appliedVoucher.freeMeal
                          ? total
                          : appliedVoucher.discountPercent
                            ? Math.round(total * appliedVoucher.discountPercent / 100)
                            : appliedVoucher.discountAmount ?? 0
                      ))
                    : total
                )}
              </span>
            </div>
          </Card>

          <Card>
            <h2 className="font-heading font-semibold text-lg mb-3">Voucher Code</h2>
            <div className="flex gap-2">
              <Input
                placeholder="Enter voucher code"
                value={voucherCode}
                onChange={(e) => { setVoucherCode(e.target.value.toUpperCase()); setAppliedVoucher(null); }}
                className="flex-1"
              />
              <Button
                type="button"
                variant="outline"
                onClick={handleApplyVoucher}
                loading={applyingVoucher}
                disabled={!voucherCode.trim()}
              >
                Apply
              </Button>
            </div>
            {appliedVoucher && (
              <p className="text-sm text-accent mt-2">
                ✓ {appliedVoucher.freeMeal ? "Free meal" : appliedVoucher.discountPercent ? `${appliedVoucher.discountPercent}% off` : `₱${appliedVoucher.discountAmount} off`} applied!
              </p>
            )}
          </Card>

          <Button
            onClick={handlePlaceOrder}
            loading={placing}
            size="lg"
            className="w-full"
          >
            {placing ? "Placing Order..." : "Place Order"}
          </Button>
        </div>
      </div>
    </div>
  );
}
