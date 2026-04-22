// CONTRACT: Institutional Layer Types
// Shared between institution flows, coordinator flows, and API routes
// Firestore collections: institutions/{id}, coordinators/{id}, institutions/{id}/students/{uid}

import { Timestamp } from 'firebase/firestore';

export type InstitutionalTier = 'pilot' | 'standard' | 'full' | 'annual';
export type InstitutionStatus = 'pending' | 'active' | 'inactive';

export interface InstitutionProfile {
  id: string;
  name: string;
  adminEmail: string;
  coordinatorId: string;
  coordinatorEmail: string;
  creditsPurchased: number;
  creditsUsed: number;
  creditsRemaining: number;
  tier: InstitutionalTier;
  tierPrice: number;
  status: InstitutionStatus;
  razorpayOrderId: string;
  createdAt: Timestamp;
  expiresAt: Timestamp;
}

export interface InstitutionStudent {
  uid: string;
  email: string;
  creditsGranted: number;
  creditsUsed: number;
  joinedAt: Timestamp;
}

export interface CoordinatorProfile {
  uid: string;
  email: string;
  displayName: string;
  institutionsReferred: string[];
  commissionOwed: number;
  commissionPaid: number;
  createdAt: Timestamp;
}

export interface InstitutionStats {
   creditsPurchased: number;
   creditsUsed: number;
   creditsRemaining: number;
   studentCount: number;
   expiresAt: number | null;
 }

export interface StudentWithUsage {
  uid: string;
  email: string;
  creditsGranted: number;
  creditsUsed: number;
  resumesExported: number;
}

export interface CoordinatorCommission {
  institutionsReferred: Array<{
    institutionId: string;
    name: string;
    tier: InstitutionalTier;
    tierPrice: number;
    createdAt: Timestamp;
  }>;
  commissionOwed: number;
  commissionPaid: number;
  totalRevenueGenerated: number;
}

export interface TierConfig {
  credits: number;
  price: number;
  pricePerCredit: number;
}
