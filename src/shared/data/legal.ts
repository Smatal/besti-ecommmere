/**
 * Business details and policy terms used by the Terms, Privacy and Refund
 * policy pages. Edit these values (not the pages) to change what they say.
 *
 * Support email and phone come from Admin → Settings, so they are not here.
 * Leave a value as an empty string to leave that line out of the pages.
 */
export const LEGAL = {
  /** Brand name shown to shoppers. */
  brandName: "Bestie Cares",
  /** Registered business / legal entity name, e.g. "Bestie Cares Private Limited". */
  legalEntityName: "",
  /** Registered business address, shown on every policy page. */
  registeredAddress: "",
  /** GSTIN, if registered. */
  gstin: "",
  /** City whose courts have jurisdiction over disputes. */
  jurisdictionCity: "",
  /**
   * Grievance Officer (required by the Consumer Protection (E-Commerce)
   * Rules, 2020). Empty name/email fall back to the support contact.
   */
  grievanceOfficerName: "",
  grievanceOfficerEmail: "",

  /** Date the policies last changed. Update it whenever you edit them. */
  lastUpdated: "24 December 2026",

  /** Days after delivery within which a return or replacement can be requested. */
  returnWindowDays: 7,
  /** Business days to start a refund once a return is approved / received. */
  refundProcessingDays: 7,
  /** Hours after delivery within which damaged / wrong items must be reported. */
  damageReportHours: 48,
  /** Typical dispatch and delivery times (keep in line with the FAQ). */
  dispatchWithin: "24 hours",
  deliveryTime: "2 to 4 business days",
} as const;
