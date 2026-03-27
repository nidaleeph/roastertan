import { Heading, Text, Button, Section } from "@react-email/components";
import { BaseLayout } from "./base-layout";

type Props = { name: string; loginUrl: string };

export function RegistrationWelcome({ name, loginUrl }: Props) {
  return (
    <BaseLayout preview={`Welcome to Roaster Tan, ${name}!`}>
      <Heading style={{ fontSize: "24px", color: "#073B4C", margin: "0 0 16px" }}>Welcome, {name}! 🎉</Heading>
      <Text style={{ fontSize: "16px", color: "#073B4C", lineHeight: "1.6" }}>
        Thanks for joining Roaster Tan! We serve fresh Filipino bowls daily — rice and soft-boiled egg included in every order.
      </Text>
      <Section style={{ textAlign: "center", margin: "24px 0" }}>
        <Button href={loginUrl} style={{ backgroundColor: "#FF6B35", color: "#FFFFFF", padding: "14px 28px", borderRadius: "12px", fontSize: "16px", fontWeight: "600", textDecoration: "none" }}>
          View Today&apos;s Menu
        </Button>
      </Section>
    </BaseLayout>
  );
}
export default RegistrationWelcome;
