const ORDERS = {
  "ORD-1001": { status: "Out for delivery", carrier: "UPS", eta: "today by 8 p.m.", tracking: "1Z-8842-1001" },
  "ORD-1002": { status: "Processing", carrier: "FedEx", eta: "ships within 24 hours", tracking: null },
  "ORD-1003": { status: "Delivered", carrier: "USPS", eta: "delivered yesterday", tracking: "9400-1003" }
};
let ticketSeq = 5000;

/** Tool definitions mirror the shape used by LLM function-calling APIs. */
export const toolDefinitions = [
  { name: "search_knowledge", description: "Search support documentation and return cited passages.", parameters: { query: "string" } },
  { name: "get_order_status", description: "Look up a customer order by ID such as ORD-1001.", parameters: { orderId: "string" } },
  { name: "get_system_status", description: "Return current platform health and active incidents.", parameters: {} },
  { name: "create_support_ticket", description: "Escalate to a human specialist with conversation context.", parameters: { summary: "string", priority: "low|normal|high" } }
];

export function createTools(retriever) {
  return {
    search_knowledge: ({ query }) => retriever.search(query, 3),
    get_order_status: ({ orderId }) => ({ orderId, ...(ORDERS[orderId?.toUpperCase()] || { status: "Not found", eta: "check the order ID and try again" }) }),
    get_system_status: () => ({ status: "operational", incidents: [], checkedAt: new Date().toISOString(), note: "All core services are operational." }),
    create_support_ticket: ({ summary, priority = "normal" }) => ({ ticketId: `SUP-${++ticketSeq}`, status: "created", priority, summary, sla: priority === "high" ? "first response within 1 business hour" : "first response within 1 business day" })
  };
}
