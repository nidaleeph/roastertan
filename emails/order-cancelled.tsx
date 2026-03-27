import { Heading, Text } from "@react-email/components";
import { BaseLayout } from "./base-layout";

type Props = { customerName: string; orderNumber: string; reason?: string; refundNote?: string };

export function OrderCancelled({ customerName, orderNumber, reason, refundNote }: Props) {
  return (
    <BaseLayout preview={`Order ${orderNumber} has been cancelled`}>
      <Heading style={{ fontSize: "24px", color: "#073B4C", margin: "0 0 16px" }}>Order Cancelled</Heading>
      <Text style={{ fontSize: "16px", color: "#073B4C", lineHeight: "1.6" }}>
        Hi {customerName}, your order <strong>#{orderNumber}</strong> has been cancelled.
      </Text>
      {reason && <Text style={{ fontSize: "14px", color: "#8B9DAF", lineHeight: "1.6" }}><strong>Reason:</strong> {reason}</Text>}
      {refundNote && <Text style={{ fontSize: "14px", color: "#06D6A0", lineHeight: "1.6" }}><strong>Refund:</strong> {refundNote}</Text>}
      <Text style={{ fontSize: "16px", color: "#073B4C", lineHeight: "1.6", marginTop: "16px" }}>
        We hope to serve you again soon! Check out today&apos;s menu for new options.
      </Text>
    </BaseLayout>
  );
}
export default OrderCancelled;
