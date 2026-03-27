import {
  Body, Container, Head, Heading, Hr, Html, Preview, Section, Text,
} from "@react-email/components";

type BaseLayoutProps = { preview: string; children: React.ReactNode };

export function BaseLayout({ preview, children }: BaseLayoutProps) {
  return (
    <Html>
      <Head />
      <Preview>{preview}</Preview>
      <Body style={{ backgroundColor: "#FFFAF5", fontFamily: "'Poppins', 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif" }}>
        <Container style={{ maxWidth: "600px", margin: "0 auto", padding: "20px" }}>
          <Section style={{ textAlign: "center", padding: "24px 0" }}>
            <Heading style={{ fontSize: "28px", fontWeight: "800", color: "#FF6B35", margin: "0" }}>
              🔥 Roaster Tan
            </Heading>
          </Section>
          <Section style={{ backgroundColor: "#FFFFFF", borderRadius: "16px", padding: "32px", border: "1px solid #FFE0CC" }}>
            {children}
          </Section>
          <Hr style={{ borderColor: "#FFE0CC", margin: "24px 0" }} />
          <Section style={{ textAlign: "center", padding: "16px 0" }}>
            <Text style={{ fontSize: "12px", color: "#8B9DAF", margin: "4px 0" }}>
              Roaster Tan — Fresh Filipino Bowls, Monday–Saturday
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
