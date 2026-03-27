import type { Metadata } from "next";
import { QRScanner } from "@/components/admin/qr-scanner";

export const metadata: Metadata = { title: "Admin — QR Scanner" };

export default function AdminScanPage() {
  return (
    <div className="p-8">
      <h1 className="font-heading font-bold text-3xl mb-8">QR Scanner</h1>
      <div className="max-w-lg">
        <QRScanner />
      </div>
    </div>
  );
}
