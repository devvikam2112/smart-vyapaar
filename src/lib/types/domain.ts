export type BusinessCategory =
  | 'Grocery & Kirana'
  | 'Medical & Pharmacy'
  | 'Bakery & Dairy'
  | 'Clothing & Boutique'
  | 'General Store'
  | 'Stationery & Books'
  | 'Other Retail';

export type SupportedLanguage = 'en' | 'hi' | 'mr';

export type PromoTone =
  | 'professional'
  | 'friendly'
  | 'attractive'
  | 'urgent'
  | 'festive'
  | 'local';

export type PromoChannel = 'whatsapp' | 'signboard' | 'advertisement' | 'caption';

export type PriorityLevel = 'critical' | 'high' | 'medium' | 'low';

export type AlertSeverity = 'critical' | 'warning' | 'info' | 'success';

export type InventoryStatus = 'normal' | 'near_expiry' | 'expired' | 'low_stock' | 'overstock';

export interface MerchantProfile {
  id: string;
  businessName: string;
  businessCategory: BusinessCategory;
  ownerName: string;
  shopLocation: string;
  preferredLanguage: SupportedLanguage;
  currency: 'INR';
  phone?: string;
  email?: string;
  gstin?: string;
  pan?: string;
  taxIdType?: 'gstin' | 'pan' | 'none';
  taxIdVerified?: boolean;
  taxIdDetails?: string;
  updatedAt: string;
}

export interface CustomBundle {
  id: string;
  title: string;
  itemIds: string[];
  itemNames: string[];
  originalTotal: number;
  discountPercent: number;
  bundlePrice: number;
  createdAt: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  category: string;
  quantity: number;
  unitPrice: number; // INR
  expiryOrRestockDate: string; // YYYY-MM-DD
  dateType: 'expiry' | 'restock';
  minThreshold: number;
  maxThreshold?: number;
  supplier?: string;
  description?: string;
  dailySalesRate?: number;
  createdAt: string;
  updatedAt: string;
}

export interface ClearanceRecommendation {
  itemId: string;
  itemName: string;
  category: string;
  quantity: number;
  unitPrice: number;
  expiryDate: string;
  daysUntilExpiry: number | null;
  priority: PriorityLevel;
  reasons: string[];
  recommendedAction: string;
  suggestedDiscountPercent: number;
  discountedPrice: number;
  estimatedRecoveryValue: number;
  source: 'deterministic' | 'ai-enhanced';
}

export interface RestockRecommendation {
  itemId: string;
  itemName: string;
  category: string;
  currentQuantity: number;
  minThreshold: number;
  recommendedReorderQty: number;
  estimatedCost: number;
  priority: PriorityLevel;
  explanation: string;
  source: 'deterministic' | 'ai-enhanced';
}

export interface SmartBundleRecommendation {
  id: string;
  title: string;
  itemIds: string[];
  itemNames: string[];
  reason: string;
  originalTotal: number;
  suggestedBundlePrice: number;
  discountPercent: number;
  potentialBenefit: string;
  source: 'deterministic' | 'ai-enhanced';
}

export interface TriageReport {
  generatedAt: string;
  aiPowered: boolean;
  aiSummary: string;
  urgentClearance: ClearanceRecommendation[];
  restockAlerts: RestockRecommendation[];
  smartBundling: SmartBundleRecommendation[];
  insights: string[];
}

export interface PromoGenerationInput {
  itemId?: string;
  bundleId?: string;
  promotionType: 'clearance' | 'bundle' | 'restock_arrival' | 'festival_offer';
  discountPercent: number;
  language: SupportedLanguage;
  tone: PromoTone;
  shopName?: string;
  shopLocation?: string;
}

export interface GeneratedPromoContent {
  whatsappMessage: string;
  advertisementCopy: string;
  clearanceAnnouncement: string;
  bundlePromo: string;
  signboardHeadline: string;
  signboardSubtext: string;
  shortCaption: string;
  language: SupportedLanguage;
  tone: PromoTone;
  aiPowered: boolean;
  generatedAt: string;
}

export interface ActivityLog {
  id: string;
  action: 'added' | 'updated' | 'deleted' | 'imported' | 'triage_run' | 'promo_created' | 'sheets_exported' | 'profile_updated';
  summary: string;
  timestamp: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  severity: AlertSeverity;
  category: 'expiry' | 'stock' | 'overstock' | 'promo' | 'activity' | 'google';
  read: boolean;
  createdAt: string;
  actionHref?: string;
}

export interface SessionUser {
  id: string;
  mode: 'google' | 'local' | 'demo';
  name: string;
  email: string;
  picture?: string;
  sheetsConnected: boolean;
  lastSheetUrl?: string;
  lastSheetSyncedAt?: string;
}

export interface DashboardMetrics {
  totalProducts: number;
  totalQuantity: number;
  totalValuation: number;
  expiringCount: number;
  expiredCount: number;
  lowStockCount: number;
  overstockCount: number;
  clearanceOpportunityValue: number;
  restockRecommendedCount: number;
}
