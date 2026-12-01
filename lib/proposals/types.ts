export type QuotationCategoryBucket = "woodwork" | "accessories" | "services";

export type QuotationDiscountScope = "overall" | "woodwork" | "accessories" | "services";
export type QuotationDiscountType = "percentage" | "fixed";

export interface QuotationCompanyInfo {
  logoUrl: string | null;
  companyName: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  website: string;
  gstin: string;
}

export interface QuotationClientInfo {
  clientName: string;
  contactNumber: string;
  email: string;
  propertyName: string;
  configuration: string;
  siteLocation: string;
}

export interface QuotationMetaInfo {
  quotationNumber: string;
  quotationDate: string;
  validTill: string;
  priceVersion: string;
  preparedBy: string;
  revisionNumber: string;
  proposalTitle: string;
}

export interface QuotationBoqLineSnapshot {
  id?: string;
  name: string;
  category: string;
  mappedBucket: QuotationCategoryBucket;
  unit?: string | null;
  quantity?: number;
  rate?: number;
  amount: number;
  included: boolean;
}

export interface QuotationRoomSummaryRow {
  id: string;
  roomName: string;
  woodwork: number;
  accessories: number;
  services: number;
  included: boolean;
  sourceBoqId?: string | null;
  sourceBoqNumber?: string | null;
  sourceRoomId?: string | null;
  items?: QuotationBoqLineSnapshot[];
}

export interface QuotationCategoryDiscount {
  type: QuotationDiscountType;
  value: number;
}

export interface QuotationDiscountConfig {
  mode: "single" | "category";
  scope: QuotationDiscountScope;
  type: QuotationDiscountType;
  value: number;
  label?: string;
  categoryDiscounts?: {
    woodwork?: QuotationCategoryDiscount;
    accessories?: QuotationCategoryDiscount;
    services?: QuotationCategoryDiscount;
    overall?: QuotationCategoryDiscount;
  };
}

export interface QuotationPaymentStage {
  id: string;
  stage: string;
  duePercent: number;
  amount: number;
}

export interface QuotationBankDetails {
  accountName: string;
  bankName: string;
  branch: string;
  accountNumber: string;
  ifsc: string;
  upiId: string;
}

export interface QuotationSignatureDetails {
  companySignatoryLabel: string;
  companySignatoryName: string;
  companySignatureUrl: string | null;
  clientAcceptedLabel: string;
  clientSignatoryCaption: string;
}

export interface QuotationData {
  company: QuotationCompanyInfo;
  client: QuotationClientInfo;
  quote: QuotationMetaInfo;
  introGreeting: string;
  introBody: string;
  rooms: QuotationRoomSummaryRow[];
  selectedBoqIds?: string[];
  discount: QuotationDiscountConfig;
  gstPercent: number;
  gstNote: string;
  paymentSchedule: QuotationPaymentStage[];
  bankDetails: QuotationBankDetails;
  scopeNotes: string;
  termsAndConditions: string[];
  signature: QuotationSignatureDetails;
  footerNote: string;
  /** Preserved fallback base quote value for legacy proposals without rooms */
  manualBaseValue?: number | null;
}

export interface QuotationDiscountLine {
  label: string;
  amount: number;
}

export interface QuotationFinancialSummary {
  woodworkTotal: number;
  accessoriesTotal: number;
  servicesTotal: number;
  totalQuoteValue: number;
  discountLines: QuotationDiscountLine[];
  totalDiscount: number;
  finalQuoteValue: number;
  gstPercent: number;
  gstAmount: number;
  grandTotal: number;
}

export interface QuotationDefaults {
  tagline: string;
  upiId: string;
  quotePrefix: string;
  defaultGstPercent: number;
  defaultPriceVersion: string;
  defaultValidityDays: number;
  defaultScopeNotes: string;
  defaultTermsAndConditions: string[];
  defaultPaymentSchedule: Array<{ stage: string; duePercent: number }>;
  defaultSignatoryName: string;
  defaultFooterNote: string;
  company?: Partial<QuotationCompanyInfo>;
  bankDetails?: Partial<QuotationBankDetails>;
}
