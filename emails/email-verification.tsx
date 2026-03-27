import { Heading, Text, Button, Section, Code } from "@react-email/components";
import { BaseLayout } from "./base-layout";

type Props = { name: string; verificationUrl: string; code?: string };

export function EmailVerification({ name, verificationUrl, code }: Props) {
  return (
    <BaseLayout preview="Verify your email address">
      <Heading style={{ fontSize: "24px", color: "#073B4C", margin: "0 0 16px" }}>Verify your email</Heading>
      <Text style={{ fontSize: "16px", color: "#073B4C", lineHeight: "1.6" }}>
        Hi {name}, please verify your email address to complete your registration.
      </Text>
      <Section style={{ textAlign: "center", margin: "24px 0" }}>
        <Button href={verificationUrl} style={{ backgroundColor: "#FF6B35", color: "#FFFFFF", padding: "14px 28px", borderRadius: "12px", fontSize: "16px", fontWeight: "600", textDecoration: "none" }}>
          Verify Email
        </Button>
      </Section>
      {code && (
        <Text style={{ fontSize: "14px", color: "#8B9DAF", textAlign: "center" }}>
          Or enter this code: <Code style={{ fontSize: "18px", fontWeight: "bold", color: "#FF6B35" }}>{code}</Code>
        </Text>
      )}
    </BaseLayout>
  );
}
export default EmailVerification;
