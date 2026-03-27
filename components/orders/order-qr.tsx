import Image from "next/image";

type OrderQRProps = {
  qrCode: string;
  orderNumber: string;
};

export function OrderQR({ qrCode, orderNumber }: OrderQRProps) {
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative w-40 h-40 rounded-xl overflow-hidden border border-border bg-white p-2">
        <Image src={qrCode} alt={`QR code for order ${orderNumber}`} fill className="object-contain" />
      </div>
      <p className="font-heading font-bold text-sm tracking-widest text-foreground">
        {orderNumber}
      </p>
      <p className="text-xs text-muted text-center">Show this QR at pickup</p>
    </div>
  );
}
