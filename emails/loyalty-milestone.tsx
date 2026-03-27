import { Heading, Text, Section, Button } from "@react-email/components";
import { BaseLayout } from "./base-layout";

type Props = { customerName: string; milestone: string; reward: string; menuUrl: string };

export function LoyaltyMilestone({ customerName, milestone, reward, menuUrl }: Props) {
  return (
    <BaseLayout preview={`Milestone reached: ${milestone}`}>
      <Heading style={{ fontSize: "24px", color: "#073B4C", margin: "0 0 16px" }}>Milestone Reached! 🏆</Heading>
      <Text style={{ fontSize: "16px", color: "#073B4C", lineHeight: "1.6" }}>
        Congratulations {customerName}! You&apos;ve hit a milestone: <strong>{milestone}</strong>
      </Text>
      <Text style={{ fontSize: "16px", color: "#073B4C", lineHeight: "1.6" }}>
        Your reward: <strong>{reward}</strong>
      </Text>
      <Section style={{ textAlign: "center", margin: "24px 0" }}>
        <Button href={menuUrl} style={{ backgroundColor: "#06D6A0", color: "#FFFFFF", padding: "14px 28px", borderRadius: "12px", fontSize: "16px", fontWeight: "600", textDecoration: "none" }}>
          Use Your Reward
        </Button>
      </Section>
    </BaseLayout>
  );
}
export default LoyaltyMilestone;
