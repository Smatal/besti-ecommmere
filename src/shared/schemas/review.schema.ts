import { z } from "zod";

export const reviewSubmitSchema = z.object({
  productId: z.string().trim().min(1, "Product is required").max(80),
  rating: z.number().int().min(1, "Please choose a star rating").max(5),
  customerName: z.string().trim().min(2, "Please enter your name").max(60, "Name is too long"),
  title: z.string().trim().max(80, "Title is too long").optional().default(""),
  comment: z
    .string()
    .trim()
    .min(10, "Please write at least 10 characters")
    .max(1000, "Please keep your review under 1000 characters"),
  /** Phone used at checkout; only used to check for a matching order, never stored on the review. */
  phone: z.string().trim().max(20).optional().default(""),
  /** Honeypot: hidden from people, bots fill it. */
  website: z.string().optional().default(""),
});

export type ReviewSubmitInput = z.input<typeof reviewSubmitSchema>;

/** A published review, as the storefront shows it. */
export interface PublicReview {
  id: string;
  customerName: string;
  rating: number;
  title: string | null;
  comment: string;
  verifiedBuyer: boolean;
  createdAt: string;
}

export interface ReviewSummary {
  average: number;
  count: number;
  /** Count per star, index 0 = 1 star … index 4 = 5 stars. */
  distribution: [number, number, number, number, number];
}
