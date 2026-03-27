import { Heading, Text, Section, Row, Column, Hr } from "@react-email/components";
import { BaseLayout } from "./base-layout";

type OrderItem = { name: string; quantity: number; unitPrice: number };
type Props = {
  customerName: string; orderNumber: string; items: OrderItem[];
  totalPrice: number; paymentMethod: string; pickupTime: string; orderUrl: string;
};

function formatPHP(amount: number): string { return `₱${amount.toFixed(2)}`; }

export function OrderConfirmation({ customerName, orderNumber, items, totalPrice, paymentMethod, pickupTime, orderUrl }: Props) {
  return (
    <BaseLayout preview={`Order ${orderNumber} confirmed!`}>
      <Heading style={{ fontSize: "24px", color: "#073B4C", margin: "0 0 8px" }}>Order Confirmed! 🎉</Heading>
      <Text style={{ fontSize: "14px", color: "#8B9DAF", margin: "0 0 20px" }}>Order #{orderNumber}</Text>
      <Text style={{ fontSize: "16px", color: "#073B4C" }}>Hi {customerName}, your order has been placed successfully.</Text>
      <Hr style={{ borderColor: "#FFE0CC", margin: "20px 0" }} />
      {items.map((item, i) => (
        <Row key={i} style={{ marginBottom: "8px" }}>
          <Column style={{ width: "60%" }}><Text style={{ fontSize: "14px", color: "#073B4C", margin: "0" }}>{item.quantity}× {item.name}</Text></Column>
          <Column style={{ width: "40%", textAlign: "right" }}><Text style={{ fontSize: "14px", color: "#073B4C", margin: "0", fontWeight: "600" }}>{formatPHP(item.unitPrice * item.quantity)}</Text></Column>
        </Row>
      ))}
      <Hr style={{ borderColor: "#FFE0CC", margin: "16px 0" }} />
      <Row>
        <Column style={{ width: "60%" }}><Text style={{ fontSize: "16px", color: "#073B4C", margin: "0", fontWeight: "700" }}>Total</Text></Column>
        <Column style={{ width: "40%", textAlign: "right" }}><Text style={{ fontSize: "18px", color: "#FF6B35", margin: "0", fontWeight: "700" }}>{formatPHP(totalPrice)}</Text></Column>
      </Row>
      <Hr style={{ borderColor: "#FFE0CC", margin: "20px 0" }} />
      <Text style={{ fontSize: "14px", color: "#073B4C" }}><strong>Payment:</strong> {paymentMethod === "GCASH" ? "📱 GCash" : "💵 Cash on Pickup"}</Text>
      <Text style={{ fontSize: "14px", color: "#073B4C" }}><strong>Pickup:</strong> {pickupTime}</Text>
      <Section style={{ textAlign: "center", margin: "24px 0" }}>
        <a href={orderUrl} style={{ backgroundColor: "#FF6B35", color: "#FFFFFF", padding: "14px 28px", borderRadius: "12px", fontSize: "16px", fontWeight: "600", textDecoration: "none", display: "inline-block" }}>Track Your Order</a>
      </Section>
    </BaseLayout>
  );
}
export default OrderConfirmation;
