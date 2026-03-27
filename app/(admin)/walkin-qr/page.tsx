"use client";

import { useState, useEffect } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import QRCode from "qrcode";

export default function WalkinQrPage() {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const walkinUrl = typeof window !== "undefined"
    ? `${window.location.origin}/walkin`
    : "/walkin";

  useEffect(() => {
    QRCode.toDataURL(walkinUrl, { width: 400, margin: 2 })
      .then(setQrDataUrl);
  }, [walkinUrl]);

  function handlePrint() {
    window.print();
  }

  return (
    <div className="max-w-md mx-auto text-center">
      <h1 className="font-heading font-bold text-3xl mb-6">Walk-In QR Code</h1>
      <p className="text-muted mb-6">
        Print this QR code and display it at your canteen.
        Customers scan it to browse the menu and order from their phone.
      </p>

      <Card className="p-8">
        {qrDataUrl && (
          <Image
            src={qrDataUrl}
            alt="Walk-in ordering QR code"
            width={300}
            height={300}
            className="mx-auto"
          />
        )}
        <p className="font-heading font-bold text-xl text-primary mt-4">
          🔥 Roaster Tan
        </p>
        <p className="text-sm text-muted mt-1">
          Scan to order — {walkinUrl}
        </p>
      </Card>

      <div className="flex gap-3 mt-6 justify-center">
        <Button onClick={handlePrint}>🖨 Print QR Code</Button>
        {qrDataUrl && (
          <a href={qrDataUrl} download="roastertan-walkin-qr.png">
            <Button variant="outline">📥 Download PNG</Button>
          </a>
        )}
      </div>
    </div>
  );
}
