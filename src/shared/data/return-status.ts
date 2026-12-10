/** Allowed next statuses for a return request. REFUNDED and REJECTED are final. */
export const RETURN_STATUS_TRANSITIONS: Record<string, string[]> = {
  REQUESTED: ["APPROVED", "REJECTED"],
  APPROVED: ["RECEIVED", "REJECTED"],
  RECEIVED: ["REFUNDED", "REJECTED"],
  REFUNDED: [],
  REJECTED: [],
};
