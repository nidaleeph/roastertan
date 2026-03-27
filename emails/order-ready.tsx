import { Heading, Text, Section } from "@react-email/components";
import { BaseLayout } from "./base-layout";

type Props = { customerName: string; orderNumber: string; orderUrl: string };

export function OrderReady({ customerName, orderNumber, orderUrl }: Props) {
  return (
    <BaseLayout preview={`Order ${orderNumber} is ready for pickup!`}>
      <Heading style={{ fontSize: "24px", color: "#073B4C", margin: "0 0 16px" }}>Your order is ready! 🔥</Heading>
      <Text style={{ fontSize: "16px", color: "#073B4C", lineHeight: "1.6" }}>
        Hi {customerName}, your order <strong>#{orderNumber}</strong> is ready for pickup! Come get it while it&apos;s hot.
      </Text>
      <Text style={{ fontSize: "16px", color: "#073B4C", lineHeight: "1.6" }}>Show your QR code at the counter for quick pickup.</Text>
      <Section style={{ textAlign: "center", margin: "24px 0" }}>
        <a href={orderUrl} style={{ backgroundColor: "#06D6A0", color: "#FFFFFF", padding: "14px 28px", borderRadius: "12px", fontSize: "16px", fontWeight: "600", textDecoration: "none", display: "inline-block" }}>View QR Code</a>
      </Section>
    </BaseLayout>
  );
}
export default OrderReady;
