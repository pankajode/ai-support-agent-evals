export const evalCases = [
  { id: "refund-timing", question: "How long does a refund take and where do I request one?", expectedDoc: "billing-refunds", expectedTool: "search_knowledge", keywords: ["5 to 10 business days", "original payment method", "Request refund"] },
  { id: "password-link", question: "I forgot my password. How long is the reset link valid?", expectedDoc: "password-reset", expectedTool: "search_knowledge", keywords: ["30 minutes", "Forgot password", "once"] },
  { id: "express-shipping", question: "How fast is express shipping and what is the cutoff?", expectedDoc: "shipping-delivery", expectedTool: "search_knowledge", keywords: ["1 to 2 business days", "2 p.m."] },
  { id: "downgrade", question: "If I downgrade my plan, when does it take effect and do I lose data?", expectedDoc: "plan-upgrade", expectedTool: "search_knowledge", keywords: ["next renewal", "does not delete"] },
  { id: "rate-limit", question: "What happens when I hit the API rate limit?", expectedDoc: "api-rate-limits", expectedTool: "search_knowledge", keywords: ["429", "Retry-After", "backoff"] },
  { id: "export", question: "How can an admin export workspace data?", expectedDoc: "data-export", expectedTool: "search_knowledge", keywords: ["CSV", "JSON", "72 hours"] },
  { id: "sso", question: "Is SAML single sign-on supported and which plan needs it?", expectedDoc: "sso-saml", expectedTool: "search_knowledge", keywords: ["Enterprise", "identity provider", "SCIM"] },
  { id: "order-tool", question: "Where is order ORD-1001?", expectedDoc: null, expectedTool: "get_order_status", keywords: ["out for delivery", "UPS", "ORD-1001"] },
  { id: "status-tool", question: "Is the API platform down right now? Check system status.", expectedDoc: "system-status", expectedTool: "get_system_status", keywords: ["operational", "No active incidents"] },
  { id: "escalation", question: "This is urgent, please escalate to a human specialist.", expectedDoc: "support-hours", expectedTool: "create_support_ticket", keywords: ["human specialist", "Ticket", "high"] },
  { id: "deletion", question: "How long is the grace period before a workspace is permanently deleted?", expectedDoc: "account-deletion", expectedTool: "search_knowledge", keywords: ["14-day grace period", "cannot be restored"] },
  { id: "security", question: "How is customer data encrypted and is it used to train models?", expectedDoc: "security-privacy", expectedTool: "search_knowledge", keywords: ["AES-256", "TLS", "never used to train"] },
  { id: "unknown", question: "What is the weather on Mars tomorrow?", expectedDoc: null, expectedTool: "search_knowledge", keywords: ["don't have a reliable answer"] }
];
