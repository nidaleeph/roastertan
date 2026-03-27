import { Heading, Text, Section, Button } from "@react-email/components";
import { BaseLayout } from "./base-layout";

type Props = { customerName: string; voucherCode: string; description: string; menuUrl: string };

export function PromoNotification({ customerName, voucherCode, description, menuUrl }: Props) {
  return (
    <BaseLayout preview={`You've got a voucher: ${description}`}>
      <Heading style={{ fontSize: "24px", color: "#073B4C", margin: "0 0 16px" }}>You&apos;ve earned a reward! 🎉</Heading>
      <Text style={{ fontSize: "16px", color: "#073B4C", lineHeight: "1.6" }}>
        Hi {customerName}, {description}
      </Text>
      <Section style={{ textAlign: "center", margin: "24px 0", padding: "20px", backgroundColor: "#FFF3EB", borderRadius: "12px" }}>
        <Text style={{ fontSize: "14px", color: "#8B9DAF", margin: "0 0 8px" }}>Your voucher code:</Text>
        <Text style={{ fontSize: "28px", fontWeight: "800", color: "#FF6B35", margin: "0", letterSpacing: "4px" }}>{voucherCode}</Text>
      </Section>
      <Section style={{ textAlign: "center", margin: "24px 0" }}>
        <Button href={menuUrl} style={{ backgroundColor: "#FF6B35", color: "#FFFFFF", padding: "14px 28px", borderRadius: "12px", fontSize: "16px", fontWeight: "600", textDecoration: "none" }}>
          Order Now
        </Button>
      </Section>
    </BaseLayout>
  );
}
export default PromoNotification;
