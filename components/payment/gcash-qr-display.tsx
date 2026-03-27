import Image from "next/image";

type GCashQRDisplayProps = {
  gcashQrUrl?: string | null;
  gcashNumber?: string | null;
};

export function GCashQRDisplay({ gcashQrUrl, gcashNumber }: GCashQRDisplayProps) {
  if (!gcashQrUrl && !gcashNumber) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-6 text-center">
        <p className="text-muted text-sm">
          GCash payment is not configured. Please contact the store.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-border bg-surface p-6 flex flex-col items-center gap-4">
      {gcashQrUrl && (
        <div className="relative w-48 h-48">
          <Image
            src={gcashQrUrl}
            alt="GCash QR Code"
            fill
            className="object-contain rounded-xl"
          />
        </div>
      )}
      {gcashNumber && (
        <div className="text-center">
          <p className="text-sm text-muted">GCash Number</p>
          <p className="text-lg font-bold font-heading text-primary">{gcashNumber}</p>
        </div>
      )}
      <p className="text-xs text-muted text-center">
        Scan or send payment to the number above, then upload your screenshot below.
      </p>
    </div>
  );
}
