'use server';

import { headers } from "next/headers";
import { ZodError } from "zod";
import { ReviewService, ReviewError } from "@/backend/services/review.service";
import type { ReviewSubmitInput } from "@/shared/schemas/review.schema";
import { apiSuccess, apiError } from "@/shared/types/api.types";

/** Best-effort limit per server instance: 5 reviews per IP per 10 minutes. */
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const recent = new Map<string, number[]>();

async function tooManyFromThisIp(): Promise<boolean> {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") || h.get("x-real-ip") || "unknown").split(",")[0]!.trim();
  const now = Date.now();
  const hits = (recent.get(ip) || []).filter((t) => now - t < WINDOW_MS);
  if (hits.length >= MAX_PER_WINDOW) {
    recent.set(ip, hits);
    return true;
  }
  hits.push(now);
  recent.set(ip, hits);
  if (recent.size > 5000) recent.clear();
  return false;
}

export async function submitReviewAction(input: ReviewSubmitInput) {
  try {
    // Bots fill the hidden field; pretend it worked and store nothing.
    if (input.website) return apiSuccess({ verifiedBuyer: false });
    if (await tooManyFromThisIp()) {
      return apiError("You have sent several reviews just now. Please try again in a few minutes.");
    }
    const result = await ReviewService.submit(input);
    return apiSuccess(result);
  } catch (error) {
    if (error instanceof ZodError) {
      return apiError(error.issues.map((i) => i.message).join(" • "), "VALIDATION_ERROR");
    }
    if (error instanceof ReviewError) {
      return apiError(error.message);
    }
    console.error("[submitReviewAction] Unexpected error:", error);
    return apiError("We could not send your review right now. Please try again.");
  }
}

export async function getProductReviewsAction(productId: string, page = 0) {
  try {
    if (!productId || productId.length > 80) return apiError("Unknown product");
    return apiSuccess(await ReviewService.getPublished(productId, Math.max(0, Math.floor(page))));
  } catch (error) {
    console.error("[getProductReviewsAction] Error:", error);
    return apiError("Reviews could not be loaded.");
  }
}
