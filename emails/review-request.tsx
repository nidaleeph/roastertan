import { Heading, Text, Section, Button } from "@react-email/components";
import { BaseLayout } from "./base-layout";

type Props = { customerName: string; dishName: string; reviewUrl: string };

export function ReviewRequest({ customerName, dishName, reviewUrl }: Props) {
  return (
    <BaseLayout preview={`How was your ${dishName}?`}>
      <Heading style={{ fontSize: "24px", color: "#073B4C", margin: "0 0 16px" }}>How was your meal? 🍽</Heading>
      <Text style={{ fontSize: "16px", color: "#073B4C", lineHeight: "1.6" }}>
        Hi {customerName}, we hope you enjoyed your <strong>{dishName}</strong>! Your feedback helps us keep cooking the best bowls.
      </Text>
      <Section style={{ textAlign: "center", margin: "24px 0" }}>
        <Button href={reviewUrl} style={{ backgroundColor: "#FF6B35", color: "#FFFFFF", padding: "14px 28px", borderRadius: "12px", fontSize: "16px", fontWeight: "600", textDecoration: "none" }}>
          Leave a Review
        </Button>
      </Section>
      <Text style={{ fontSize: "13px", color: "#8B9DAF", textAlign: "center" }}>It only takes a minute — and you can add a photo!</Text>
    </BaseLayout>
  );
}
export default ReviewRequest;
