import Stripe from "stripe";

if (!process.env.STRIPE_SECRET_KEY) {
  // Don't throw at import time in dev so the app still boots before you add keys.
  console.warn("[stripe] STRIPE_SECRET_KEY not set — checkout will fail until configured.");
}

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY ?? "sk_test_placeholder", {
  apiVersion: "2024-09-30.acacia"
});
