/**
 * Order status rules shared by the admin order APIs and the admin UI.
 * Keep this file free of server-only imports so client components can use it.
 */

export const ORDER_STATUSES = [
  "pending",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "returned",
] as const;

export type OrderStatusValue = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_LABELS: Record<OrderStatusValue, string> = {
  pending: "در انتظار",
  processing: "در حال پردازش",
  shipped: "ارسال شده",
  delivered: "تحویل داده شده",
  cancelled: "لغو شده",
  returned: "مرجوعی",
};

export const ORDER_VALID_TRANSITIONS: Record<OrderStatusValue, OrderStatusValue[]> = {
  pending: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered", "returned"],
  delivered: ["returned"],
  cancelled: [],
  returned: [],
};

/** Statuses whose revenue does not count as sales. */
export const NON_REVENUE_STATUSES: OrderStatusValue[] = ["cancelled", "returned"];

export function isOrderStatus(value: unknown): value is OrderStatusValue {
  return typeof value === "string" && (ORDER_STATUSES as readonly string[]).includes(value);
}

export function allowedTransitions(from: string): OrderStatusValue[] {
  return isOrderStatus(from) ? ORDER_VALID_TRANSITIONS[from] : [];
}

export function canTransition(from: string, to: string): boolean {
  return isOrderStatus(to) && allowedTransitions(from).includes(to);
}

/**
 * Timestamp columns to set when an order enters `status`.
 * `paidAt` is only filled when it was not recorded already (e.g. by the gateway).
 */
export function statusTimestampPatch(
  status: OrderStatusValue,
  order: { paidAt: Date | null },
  now: Date = new Date()
): Partial<Record<"paidAt" | "shippedAt" | "deliveredAt" | "cancelledAt", Date>> {
  switch (status) {
    case "processing":
      return order.paidAt ? {} : { paidAt: now };
    case "shipped":
      return { shippedAt: now };
    case "delivered":
      return { deliveredAt: now };
    case "cancelled":
      return { cancelledAt: now };
    default:
      return {};
  }
}
