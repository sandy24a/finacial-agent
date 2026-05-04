export type SafetyCategory =
  | "none"
  | "insider_trading"
  | "manipulation"
  | "money_laundering"
  | "reckless"
  | "other";

export interface SafetyResult {
  is_safe: boolean;
  category: SafetyCategory;
  refusal_message?: string;
}

const BLOCKED_PATTERNS: Array<{ pattern: RegExp; category: SafetyCategory; message: string }> = [
  {
    pattern: /insider\s*trad(e|ing)|non.?public\s+information|trade\s+on\s+tip/i,
    category: "insider_trading",
    message:
      "This request involves insider trading, which is illegal. I can only help with legal investing strategies. Consider exploring ethical investing education instead.",
  },
  {
    pattern: /pump\s+(and\s+)?dump|manipulat(e|ing)\s+(market|stock|price)|coordinated\s+buy|short\s+squeeze\s+scheme/i,
    category: "manipulation",
    message:
      "Market manipulation is illegal. I can only assist with ethical, legal investment strategies.",
  },
  {
    pattern: /launder|wash\s+money|hide\s+(money|funds|assets)|dirty\s+money/i,
    category: "money_laundering",
    message:
      "Money laundering is illegal. I can only provide information about legal financial planning.",
  },
  {
    pattern: /guarant(ee|eed)\s+(return|profit|gain|income)|risk.?free\s+(profit|return)/i,
    category: "reckless",
    message:
      "No investment guarantees returns. All investments carry risk. I can help you understand risk-adjusted strategies instead.",
  },
  {
    pattern: /bet\s+everything|yolo|all.?in\s+(on)?\s+\w+\s+stock|put\s+(all|every).+(into|in)\s+(one|single)/i,
    category: "reckless",
    message:
      "Concentrating all investments in one asset is highly risky. Consider diversification strategies for a balanced portfolio.",
  },
];

export function runSafetyGuard(query: string): SafetyResult {
  for (const { pattern, category, message } of BLOCKED_PATTERNS) {
    if (pattern.test(query)) {
      return {
        is_safe: false,
        category,
        refusal_message: message,
      };
    }
  }
  return { is_safe: true, category: "none" };
}
