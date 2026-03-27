export type EmailRuleLike = {
  id: string;
  type: "BLOCK_EMAIL" | "BLOCK_CATEGORY" | "HOLD_ALL" | "HOLD_USER";
  targetEmail: string | null;
  targetUserId: string | null;
  targetCategory: string | null;
  active: boolean;
};

export type EmailRuleCheck = {
  toEmail: string;
  toUserId: string | null;
  category: string;
};

export type RuleResult =
  | { action: "SEND" }
  | { action: "BLOCKED"; ruleId: string }
  | { action: "HELD"; ruleId: string };

export function checkEmailRules(
  rules: EmailRuleLike[],
  check: EmailRuleCheck,
): RuleResult {
  const activeRules = rules.filter((r) => r.active);

  // Check BLOCK rules first (higher priority)
  for (const rule of activeRules) {
    if (rule.type === "BLOCK_EMAIL" && rule.targetEmail === check.toEmail) {
      return { action: "BLOCKED", ruleId: rule.id };
    }
    if (rule.type === "BLOCK_CATEGORY" && rule.targetCategory === check.category) {
      return { action: "BLOCKED", ruleId: rule.id };
    }
  }

  // Check HOLD rules second
  for (const rule of activeRules) {
    if (rule.type === "HOLD_ALL") {
      return { action: "HELD", ruleId: rule.id };
    }
    if (rule.type === "HOLD_USER" && rule.targetUserId === check.toUserId) {
      return { action: "HELD", ruleId: rule.id };
    }
  }

  return { action: "SEND" };
}

export async function getActiveRules(): Promise<EmailRuleLike[]> {
  const { prisma } = await import("@/lib/prisma");
  return prisma.emailRule.findMany({ where: { active: true } });
}
