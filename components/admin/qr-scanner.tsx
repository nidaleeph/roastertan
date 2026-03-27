"use client";

import { useState, useEffect, useRef } from "react";
import toast from "react-hot-toast";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { OrderStatusBadge } from "@/components/orders/order-status";
import { formatCurrency } from "@/lib/utils";

type Order = {
  id: string;
  orderNumber: string;
  status: string;
  totalPrice: number | string;
  user: { name: string; email: string };
  orderItems: { quantity: number; dish: { name: string } }[];
};

declare global {
  interface Window {
    BarcodeDetector?: new (options?: { formats: string[] }) => {
      detect: (source: HTMLVideoElement) => Promise<{ rawValue: string }[]>;
    };
  }
}

export function QRScanner() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [scanning, setScanning] = useState(false);
  const [scannedOrder, setScannedOrder] = useState<Order | null>(null);
  const [completing, setCompleting] = useState(false);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);

  async function startCamera() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setScanning(true);
      scanLoop();
    } catch {
      toast.error("Camera access denied");
    }
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    setScanning(false);
  }

  async function scanLoop() {
    if (!window.BarcodeDetector) {
      toast.error("BarcodeDetector not supported in this browser");
      return;
    }

    const detector = new window.BarcodeDetector({ formats: ["qr_code"] });

    async function detect() {
      if (!videoRef.current || !streamRef.current) return;
      try {
        const results = await detector.detect(videoRef.current);
        if (results.length > 0) {
          const rawValue = results[0].rawValue;
          stopCamera();
          await fetchOrder(rawValue);
          return;
        }
      } catch {
        // continue scanning
      }
      rafRef.current = requestAnimationFrame(detect);
    }

    rafRef.current = requestAnimationFrame(detect);
  }

  async function fetchOrder(orderNumber: string) {
    try {
      const res = await fetch(`/api/orders?orderNumber=${encodeURIComponent(orderNumber)}&admin=true`);
      if (!res.ok) {
        toast.error("Order not found");
        return;
      }
      const data = await res.json();
      // The admin orders endpoint returns array; filter by orderNumber
      const orders: Order[] = Array.isArray(data) ? data : [data];
      const match = orders.find((o) => o.orderNumber === orderNumber);
      if (match) {
        setScannedOrder(match);
      } else {
        toast.error("Order not found");
      }
    } catch {
      toast.error("Failed to fetch order");
    }
  }

  async function handleComplete() {
    if (!scannedOrder) return;
    setCompleting(true);
    try {
      const res = await fetch(`/api/orders/${scannedOrder.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "COMPLETED" }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error ?? "Failed to complete order");
      }
      toast.success("Order completed!");
      setScannedOrder(null);
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setCompleting(false);
    }
  }

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  return (
    <div className="flex flex-col gap-6">
      {/* Camera */}
      <Card>
        <h2 className="font-heading font-semibold text-lg mb-4">Camera Scanner</h2>
        <div className="flex flex-col items-center gap-4">
          <div className="relative w-full max-w-sm aspect-square rounded-2xl overflow-hidden bg-black">
            <video
              ref={videoRef}
              className="w-full h-full object-cover"
              muted
              playsInline
            />
            {scanning && (
              <div className="absolute inset-0 border-4 border-primary/60 rounded-2xl animate-pulse pointer-events-none" />
            )}
            {!scanning && (
              <div className="absolute inset-0 flex items-center justify-center text-white/50 text-sm">
                Camera off
              </div>
            )}
          </div>

          <div className="flex gap-3">
            {!scanning ? (
              <Button onClick={startCamera}>Start Scanner</Button>
            ) : (
              <Button variant="outline" onClick={stopCamera}>Stop Scanner</Button>
            )}
          </div>

          <p className="text-xs text-muted text-center">
            Point the camera at an order QR code to look up the order.
          </p>
        </div>
      </Card>

      {/* Scanned Order Details */}
      {scannedOrder && (
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-heading font-semibold text-lg">Scanned Order</h2>
            <OrderStatusBadge status={scannedOrder.status} />
          </div>

          <div className="flex flex-col gap-2 mb-4">
            <div className="flex justify-between">
              <span className="text-sm text-muted">Order #</span>
              <span className="font-bold font-heading text-sm">{scannedOrder.orderNumber}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted">Customer</span>
              <span className="text-sm font-medium">{scannedOrder.user.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm text-muted">Total</span>
              <span className="text-sm font-bold text-primary">{formatCurrency(Number(scannedOrder.totalPrice))}</span>
            </div>
          </div>

          <div className="border-t border-border pt-3 mb-4">
            {scannedOrder.orderItems.map((item, i) => (
              <p key={i} className="text-sm text-muted">
                {item.quantity}× {item.dish.name}
              </p>
            ))}
          </div>

          <div className="flex gap-3">
            {scannedOrder.status === "READY" && (
              <Button onClick={handleComplete} loading={completing}>
                Complete Order
              </Button>
            )}
            <Button variant="ghost" onClick={() => setScannedOrder(null)}>
              Clear
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
