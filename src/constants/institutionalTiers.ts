// CONTRACT: Institutional Pricing Tiers
// Hardcoded pricing for B2B institutional layer
// Prices in INR, credits = resume downloads allowed

import { InstitutionalTier, TierConfig } from '../types/institutional';

export const TIERS: Record<InstitutionalTier, TierConfig> = {
  pilot: { credits: 50, price: 4500, pricePerCredit: 90 },
  standard: { credits: 200, price: 14000, pricePerCredit: 70 },
  full: { credits: 400, price: 24000, pricePerCredit: 60 },
  annual: { credits: 600, price: 33000, pricePerCredit: 55 },
};

export const COORDINATOR_COMMISSION_RATE = 0.10;
export const CREDIT_EXPIRY_MONTHS = 12;
