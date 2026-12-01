import type {
  QuotationBankDetails,
  QuotationBoqLineSnapshot,
  QuotationCategoryBucket,
  QuotationClientInfo,
  QuotationCompanyInfo,
  QuotationData,
  QuotationDefaults,
  QuotationDiscountConfig,
  QuotationDiscountLine,
  QuotationFinancialSummary,
  QuotationMetaInfo,
  QuotationPaymentStage,
  QuotationRoomSummaryRow,
} from "./types";

export const DEFAULT_SCOPE_NOTES =
  "Includes supply and installation of all woodwork, laminates, hardware and finishes as listed in the item-wise details. Excludes civil work, electrical and plumbing, false ceiling, lighting, loose furniture, appliances and decor unless specifically listed.";

export const DEFAULT_TERMS_AND_CONDITIONS: string[] = [
  "This quotation is valid until the date mentioned above; rates may be revised thereafter.",
  "Quoted values are exclusive of GST, which will be charged extra as applicable.",
  "Work will commence only after receipt of the advance payment and signed acceptance of this quotation.",
  "Any work not mentioned in this quotation, or changes requested after approval, will be quoted and billed separately.",
  "Timelines are indicative and are counted from the date of site readiness and final design and material approvals.",
  "Shades, textures and finishes may vary slightly from the samples shown; final selections must be approved in writing.",
  "Civil, electrical, plumbing, HVAC, loose furniture and appliances are excluded unless specifically listed.",
  "Payments are to be made as per the payment schedule; delayed payments may affect the project timeline.",
  "Workmanship defects will be rectified within the warranty period agreed in writing; misuse and wear & tear are excluded.",
];

export const DEFAULT_PAYMENT_STAGES: Array<{ stage: string; duePercent: number }> = [
  { stage: "Advance on order confirmation", duePercent: 50 },
  { stage: "On design approval", duePercent: 25 },
  { stage: "On delivery / go-live", duePercent: 25 },
];

export const DEFAULT_GST_NOTE =
  "GST is shown separately above; the Final Quote Value is exclusive of GST.";

export const DEFAULT_FOOTER_NOTE = "Thank you for the opportunity to work with you.";

function roundRupees(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.round(val);
}

function clampNonNegative(val: unknown): number {
  const num = Number(val);
  if (!Number.isFinite(num) || num < 0) return 0;
  return num;
}

/**
 * Formats an amount in Indian numbering format with rupee symbol (e.g. "₹ 6,82,570").
 * When `dashOnZero` is true and value is 0, returns an en-dash "–".
 */
export function formatIndianRupee(val: number | null | undefined, dashOnZero = false): string {
  const num = Number(val ?? 0);
  if (!Number.isFinite(num) || num === 0) {
    return dashOnZero ? "–" : "₹ 0";
  }
  const rounded = Math.round(num);
  const absFormatted = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  }).format(Math.abs(rounded));
  return rounded < 0 ? `-₹ ${absFormatted}` : `₹ ${absFormatted}`;
}

/**
 * Formats a date string into DD-MMM-YYYY matching the quotation template (e.g. "01-Feb-2026").
 */
export function formatQuoteDate(val: string | null | undefined): string {
  if (!val) return "—";
  const d = new Date(val);
  if (isNaN(d.getTime())) return String(val);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const day = String(d.getDate()).padStart(2, "0");
  const month = months[d.getMonth()];
  const year = d.getFullYear();
  return `${day}-${month}-${year}`;
}

export function currentMonthYearLabel(date = new Date()): string {
  return date.toLocaleDateString("en-US", { month: "long", year: "numeric" }).replace(" ", ", ");
}

/**
 * Maps BOQ category/item names into the three quotation summary columns:
 * Woodwork, Accessories, or Services.
 */
export function categorizeBoqBucket(
  categoryName?: string | null,
  itemName?: string | null
): QuotationCategoryBucket {
  const text = `${categoryName || ""} ${itemName || ""}`.toLowerCase();

  // Explicit Accessories / Hardware / Appliances signals
  if (
    /\b(accessor|hardware|fitting|fixture|appliance|hinge|channel|handle|basket|chimney|hob|sink|faucet|mirror|glass|decor|soft furnish|curtain|blind|cushion|rug)\b/.test(
      text
    )
  ) {
    return "accessories";
  }

  // Explicit Services / MEP / Civil / Ceiling / Painting / Flooring signals
  if (
    /\b(service|electrical|plumbing|civil|ceiling|false ceiling|painting|polish|flooring|tile|tiling|hvac|lighting|light|wiring|installation|labour|labor|demolition|waterproof|masonry|design fee|supervision|wall & ceiling|general|other)\b/.test(
      text
    )
  ) {
    return "services";
  }

  // Explicit Woodwork / Furniture / Carpentry / Modular signals
  if (
    /\b(woodwork|wood|carpentry|furniture|wardrobe|storage|cabinet|kitchen|modular|joinery|partition|panel|panelling|laminate|veneer|bed|table|sofa|unit|tv unit|study|desk|crockery|vanity|shelf|shelving|door)\b/.test(
      text
    )
  ) {
    return "woodwork";
  }

  // Default any remaining custom category to woodwork for interior fitout BOQs unless service-like
  return "woodwork";
}

function resolveBoqItemAmount(item: Record<string, unknown>): number {
  const direct = Number(item.amount);
  if (Number.isFinite(direct) && direct > 0) {
    // Notice boq_items.amount in DB includes waste & tax if stored via generated column:
    // round(quantity * rate * (1 + waste/100) * (1 + tax/100), 2).
    // For quotation exclusive-of-GST room breakdown, derive pre-tax amount when rate/qty/tax are present!
    const qty = Number(item.quantity);
    const rate = Number(item.rate);
    const waste = Number(item.waste_percent ?? item.wastePercent ?? 0);
    const tax = Number(item.tax_percent ?? item.taxPercent ?? 0);
    if (Number.isFinite(qty) && qty > 0 && Number.isFinite(rate) && rate >= 0) {
      const preTax = qty * rate * (1 + (Number.isFinite(waste) ? waste : 0) / 100);
      const expectedWithTax = Math.round(preTax * (1 + (Number.isFinite(tax) ? tax : 0) / 100) * 100) / 100;
      if (tax > 0 && Math.abs(direct - expectedWithTax) <= 1.0) {
        return Math.round(preTax);
      }
    }
    return Math.round(direct);
  }
  const qty = Number(item.quantity) || 0;
  const rate = Number(item.rate) || 0;
  const waste = Number(item.waste_percent ?? item.wastePercent ?? 0) || 0;
  return Math.round(qty * rate * (1 + waste / 100));
}

/**
 * Maps BOQ rooms/categories/items into dynamic Room-Wise Summary rows.
 */
export function mapBoqRoomsToQuotationSummary(
  rooms: Array<Record<string, unknown>>,
  sourceBoqId?: string | null,
  sourceBoqNumber?: string | null
): QuotationRoomSummaryRow[] {
  if (!Array.isArray(rooms)) return [];

  return rooms.map((room, rIdx) => {
    let woodwork = 0;
    let accessories = 0;
    let services = 0;
    const itemSnapshots: QuotationBoqLineSnapshot[] = [];

    const categories = Array.isArray(room.categories) ? (room.categories as Array<Record<string, unknown>>) : [];
    for (const cat of categories) {
      const catName = String(cat.name || "");
      const items = Array.isArray(cat.items) ? (cat.items as Array<Record<string, unknown>>) : [];
      for (const item of items) {
        const amount = resolveBoqItemAmount(item);
        const bucket = categorizeBoqBucket(catName, String(item.name || ""));
        if (bucket === "woodwork") woodwork += amount;
        else if (bucket === "accessories") accessories += amount;
        else services += amount;

        itemSnapshots.push({
          id: item.id ? String(item.id) : undefined,
          name: String(item.name || "Item"),
          category: catName || "General",
          mappedBucket: bucket,
          unit: item.unit ? String(item.unit) : null,
          quantity: Number(item.quantity) || 1,
          rate: Number(item.rate) || 0,
          amount,
          included: true,
        });
      }
    }

    return {
      id: String(room.id || `room-${rIdx + 1}`),
      roomName: String(room.name || `Area ${rIdx + 1}`),
      woodwork: roundRupees(woodwork),
      accessories: roundRupees(accessories),
      services: roundRupees(services),
      included: true,
      sourceBoqId: sourceBoqId || null,
      sourceBoqNumber: sourceBoqNumber || null,
      sourceRoomId: room.id ? String(room.id) : null,
      items: itemSnapshots,
    };
  });
}

/**
 * Recomputes a single room row's category totals from its included items (if item-level selection is active).
 */
export function recalculateRoomRowFromItems(row: QuotationRoomSummaryRow): QuotationRoomSummaryRow {
  if (!row.items || row.items.length === 0) return row;
  let woodwork = 0;
  let accessories = 0;
  let services = 0;
  for (const item of row.items) {
    if (!item.included) continue;
    const amt = clampNonNegative(item.amount);
    if (item.mappedBucket === "woodwork") woodwork += amt;
    else if (item.mappedBucket === "accessories") accessories += amt;
    else services += amt;
  }
  return {
    ...row,
    woodwork: roundRupees(woodwork),
    accessories: roundRupees(accessories),
    services: roundRupees(services),
  };
}

function computeSingleDiscountAmount(
  baseAmount: number,
  type: "percentage" | "fixed",
  value: number
): number {
  const v = clampNonNegative(value);
  if (baseAmount <= 0 || v <= 0) return 0;
  if (type === "percentage") {
    const pct = Math.min(100, v);
    return Math.min(baseAmount, roundRupees((baseAmount * pct) / 100));
  }
  return Math.min(baseAmount, roundRupees(v));
}

/**
 * Computes Room Totals, Category Totals, Discounts (percentage, fixed, category-specific, overall),
 * Final Quote Value, GST, and Grand Total.
 */
export function calculateQuotationFinancials(
  rooms: QuotationRoomSummaryRow[],
  discount: QuotationDiscountConfig | null | undefined,
  gstPercent: number,
  manualBaseValue?: number | null
): QuotationFinancialSummary {
  const activeRooms = (rooms || []).filter((r) => r.included !== false);

  let woodworkTotal = 0;
  let accessoriesTotal = 0;
  let servicesTotal = 0;

  for (const r of activeRooms) {
    woodworkTotal += clampNonNegative(r.woodwork);
    accessoriesTotal += clampNonNegative(r.accessories);
    servicesTotal += clampNonNegative(r.services);
  }

  woodworkTotal = roundRupees(woodworkTotal);
  accessoriesTotal = roundRupees(accessoriesTotal);
  servicesTotal = roundRupees(servicesTotal);

  let totalQuoteValue = woodworkTotal + accessoriesTotal + servicesTotal;
  if (activeRooms.length === 0 && manualBaseValue && manualBaseValue > 0) {
    totalQuoteValue = roundRupees(manualBaseValue);
  }

  const discountLines: QuotationDiscountLine[] = [];
  let totalDiscount = 0;

  if (discount) {
    if (discount.mode === "category" && discount.categoryDiscounts) {
      const cd = discount.categoryDiscounts;
      const entries: Array<{ key: "woodwork" | "accessories" | "services"; base: number; title: string }> = [
        { key: "woodwork", base: woodworkTotal, title: "woodwork" },
        { key: "accessories", base: accessoriesTotal, title: "accessories" },
        { key: "services", base: servicesTotal, title: "services" },
      ];
      for (const entry of entries) {
        const cfg = cd[entry.key];
        if (cfg && clampNonNegative(cfg.value) > 0) {
          const amt = computeSingleDiscountAmount(entry.base, cfg.type, cfg.value);
          if (amt > 0) {
            totalDiscount += amt;
            const label =
              cfg.type === "percentage"
                ? `(-) Discount @ ${Math.min(100, clampNonNegative(cfg.value))}% on ${entry.title}`
                : `(-) Discount on ${entry.title}`;
            discountLines.push({ label, amount: amt });
          }
        }
      }
      if (cd.overall && clampNonNegative(cd.overall.value) > 0) {
        const remaining = Math.max(0, totalQuoteValue - totalDiscount);
        const amt = computeSingleDiscountAmount(remaining, cd.overall.type, cd.overall.value);
        if (amt > 0) {
          totalDiscount += amt;
          const label =
            cd.overall.type === "percentage"
              ? `(-) Additional Discount @ ${Math.min(100, clampNonNegative(cd.overall.value))}%`
              : "(-) Additional Discount";
          discountLines.push({ label, amount: amt });
        }
      }
    } else if (clampNonNegative(discount.value) > 0) {
      const scope = discount.scope || "overall";
      const targetBase =
        scope === "woodwork"
          ? woodworkTotal
          : scope === "accessories"
          ? accessoriesTotal
          : scope === "services"
          ? servicesTotal
          : totalQuoteValue;

      const amt = computeSingleDiscountAmount(targetBase, discount.type || "percentage", discount.value);
      if (amt > 0) {
        totalDiscount = amt;
        const customLabel = discount.label?.trim();
        let label = customLabel || "";
        if (!label) {
          const scopeSuffix = scope === "overall" ? "" : ` on ${scope}`;
          label =
            (discount.type || "percentage") === "percentage"
              ? `(-) Discount @ ${Math.min(100, clampNonNegative(discount.value))}%${scopeSuffix}`
              : `(-) Discount${scopeSuffix}`;
        }
        discountLines.push({ label, amount: amt });
      }
    }
  }

  totalDiscount = Math.min(totalQuoteValue, roundRupees(totalDiscount));
  const finalQuoteValue = Math.max(0, totalQuoteValue - totalDiscount);
  const safeGstPercent = Math.min(100, clampNonNegative(gstPercent));
  const gstAmount = roundRupees((finalQuoteValue * safeGstPercent) / 100);
  const grandTotal = finalQuoteValue + gstAmount;

  return {
    woodworkTotal,
    accessoriesTotal,
    servicesTotal,
    totalQuoteValue,
    discountLines,
    totalDiscount,
    finalQuoteValue,
    gstPercent: safeGstPercent,
    gstAmount,
    grandTotal,
  };
}

/**
 * Computes exact rounded payment stage amounts using largest-remainder (Hamilton) reconciliation
 * so that when percentages sum to 100%, stage amounts sum strictly to `grandTotal`.
 */
export function reconcilePaymentSchedule(
  stages: Array<{ id?: string; stage: string; duePercent: number; amount?: number }>,
  grandTotal: number
): {
  stages: QuotationPaymentStage[];
  totalPercent: number;
  totalAmount: number;
  isValidPercent: boolean;
} {
  const safeTotal = roundRupees(clampNonNegative(grandTotal));
  const normalized = (stages || []).map((s, idx) => ({
    id: s.id || `stage-${idx + 1}`,
    stage: s.stage || `Stage ${idx + 1}`,
    duePercent: clampNonNegative(s.duePercent),
  }));

  const totalPercent = Math.round(normalized.reduce((sum, s) => sum + s.duePercent, 0) * 100) / 100;
  const isValidPercent = Math.abs(totalPercent - 100) < 0.01;

  if (normalized.length === 0) {
    return { stages: [], totalPercent: 0, totalAmount: 0, isValidPercent: false };
  }

  const exactAmounts = normalized.map((s) => (safeTotal * s.duePercent) / 100);
  const floored = exactAmounts.map((v) => Math.floor(v));

  if (isValidPercent) {
    let remainder = safeTotal - floored.reduce((a, b) => a + b, 0);
    const ranked = exactAmounts
      .map((exact, idx) => ({ idx, frac: exact - floored[idx] }))
      .sort((a, b) => b.frac - a.frac);
    for (let i = 0; i < ranked.length && remainder > 0; i++) {
      floored[ranked[i].idx] += 1;
      remainder -= 1;
    }
  } else {
    for (let i = 0; i < exactAmounts.length; i++) {
      floored[i] = Math.round(exactAmounts[i]);
    }
  }

  const finalStages: QuotationPaymentStage[] = normalized.map((s, idx) => ({
    id: s.id,
    stage: s.stage,
    duePercent: s.duePercent,
    amount: floored[idx],
  }));

  return {
    stages: finalStages,
    totalPercent,
    totalAmount: finalStages.reduce((sum, s) => sum + s.amount, 0),
    isValidPercent,
  };
}

export function buildDefaultQuotationDefaults(partial?: Partial<QuotationDefaults>): QuotationDefaults {
  return {
    tagline: partial?.tagline || "Interior Design & Turnkey Execution",
    upiId: partial?.upiId || "",
    quotePrefix: partial?.quotePrefix || "QT",
    defaultGstPercent: partial?.defaultGstPercent ?? 18,
    defaultPriceVersion: partial?.defaultPriceVersion || currentMonthYearLabel(),
    defaultValidityDays: partial?.defaultValidityDays ?? 30,
    defaultScopeNotes: partial?.defaultScopeNotes || DEFAULT_SCOPE_NOTES,
    defaultTermsAndConditions:
      partial?.defaultTermsAndConditions && partial.defaultTermsAndConditions.length > 0
        ? partial.defaultTermsAndConditions
        : [...DEFAULT_TERMS_AND_CONDITIONS],
    defaultPaymentSchedule:
      partial?.defaultPaymentSchedule && partial.defaultPaymentSchedule.length > 0
        ? partial.defaultPaymentSchedule
        : DEFAULT_PAYMENT_STAGES.map((s) => ({ ...s })),
    defaultSignatoryName: partial?.defaultSignatoryName || "",
    defaultFooterNote: partial?.defaultFooterNote || DEFAULT_FOOTER_NOTE,
    company: partial?.company,
    bankDetails: partial?.bankDetails,
  };
}

/**
 * Builds or normalizes a complete QuotationData object from partial inputs, defaults, and legacy proposal fields.
 */
export function buildCompleteQuotationData(input: {
  existing?: Partial<QuotationData> | null;
  proposal?: {
    proposalCode?: string;
    projectName?: string;
    clientName?: string;
    proposedValue?: number;
    expiryDate?: string | null;
    scopeItems?: string[];
    internalNotes?: string | null;
    createdAt?: string | null;
  };
  companyDefaults?: Partial<QuotationCompanyInfo>;
  clientDefaults?: Partial<QuotationClientInfo>;
  bankDefaults?: Partial<QuotationBankDetails>;
  quotationDefaults?: Partial<QuotationDefaults>;
  preparedBy?: string;
  signatureUrl?: string | null;
}): QuotationData {
  const ex = input.existing || {};
  const prop = input.proposal || {};
  const qDef = buildDefaultQuotationDefaults(input.quotationDefaults);
  const compDef = input.companyDefaults || {};
  const cliDef = input.clientDefaults || {};
  const bankDef = input.bankDefaults || {};

  const createdIso = prop.createdAt
    ? new Date(prop.createdAt).toISOString().slice(0, 10)
    : new Date().toISOString().slice(0, 10);
  const validTillDefault =
    prop.expiryDate ||
    new Date(Date.now() + (qDef.defaultValidityDays || 30) * 86400000).toISOString().slice(0, 10);

  const clientName = ex.client?.clientName ?? prop.clientName ?? cliDef.clientName ?? "Client";
  const projectName = prop.projectName ?? cliDef.propertyName ?? "";

  const company: QuotationCompanyInfo = {
    logoUrl: ex.company?.logoUrl ?? compDef.logoUrl ?? null,
    companyName: ex.company?.companyName ?? compDef.companyName ?? "Your Company Name",
    tagline: ex.company?.tagline ?? compDef.tagline ?? qDef.tagline,
    address: ex.company?.address ?? compDef.address ?? "",
    phone: ex.company?.phone ?? compDef.phone ?? "",
    email: ex.company?.email ?? compDef.email ?? "",
    website: ex.company?.website ?? compDef.website ?? "",
    gstin: ex.company?.gstin ?? compDef.gstin ?? "",
  };

  const client: QuotationClientInfo = {
    clientName,
    contactNumber: ex.client?.contactNumber ?? cliDef.contactNumber ?? "",
    email: ex.client?.email ?? cliDef.email ?? "",
    propertyName: ex.client?.propertyName ?? cliDef.propertyName ?? projectName,
    configuration: ex.client?.configuration ?? cliDef.configuration ?? "",
    siteLocation: ex.client?.siteLocation ?? cliDef.siteLocation ?? "",
  };

  const quote: QuotationMetaInfo = {
    quotationNumber: ex.quote?.quotationNumber ?? prop.proposalCode ?? "PROP-0001",
    quotationDate: ex.quote?.quotationDate ?? createdIso,
    validTill: ex.quote?.validTill ?? validTillDefault,
    priceVersion: ex.quote?.priceVersion ?? qDef.defaultPriceVersion,
    preparedBy: ex.quote?.preparedBy ?? input.preparedBy ?? "",
    revisionNumber: ex.quote?.revisionNumber ?? "R0",
    proposalTitle:
      ex.quote?.proposalTitle ??
      (projectName ? `Interior Works - ${projectName}` : "Interior Works Quotation"),
  };

  let rooms: QuotationRoomSummaryRow[] = Array.isArray(ex.rooms) ? ex.rooms : [];
  if (rooms.length === 0 && prop.scopeItems && prop.scopeItems.length > 0 && !ex.manualBaseValue) {
    // Legacy proposals with scope_items but no structured rooms: synthesize clean summary row if value > 0
    const baseVal = clampNonNegative(prop.proposedValue);
    if (baseVal > 0 && prop.scopeItems.length <= 12) {
      // Keep as single summary row for legacy fallback unless user adds rooms
      rooms = [
        {
          id: "legacy-scope-1",
          roomName: projectName || "Interior Fitout Works",
          woodwork: roundRupees(baseVal / (1 + (ex.gstPercent ?? 0) / 100)),
          accessories: 0,
          services: 0,
          included: true,
        },
      ];
    }
  }

  const gstPercent =
    ex.gstPercent !== undefined && ex.gstPercent !== null
      ? clampNonNegative(ex.gstPercent)
      : qDef.defaultGstPercent;

  const discount: QuotationDiscountConfig = ex.discount
    ? {
        mode: ex.discount.mode || "single",
        scope: ex.discount.scope || "overall",
        type: ex.discount.type || "percentage",
        value: clampNonNegative(ex.discount.value),
        label: ex.discount.label,
        categoryDiscounts: ex.discount.categoryDiscounts,
      }
    : {
        mode: "single",
        scope: "overall",
        type: "percentage",
        value: 0,
      };

  const manualBaseValue =
    ex.manualBaseValue !== undefined
      ? ex.manualBaseValue
      : rooms.length === 0 && prop.proposedValue
      ? roundRupees(prop.proposedValue / (1 + gstPercent / 100))
      : null;

  const summary = calculateQuotationFinancials(rooms, discount, gstPercent, manualBaseValue);

  const rawStages =
    ex.paymentSchedule && ex.paymentSchedule.length > 0
      ? ex.paymentSchedule
      : qDef.defaultPaymentSchedule;
  const reconciled = reconcilePaymentSchedule(rawStages, summary.grandTotal);

  const bankDetails: QuotationBankDetails = {
    accountName: ex.bankDetails?.accountName ?? bankDef.accountName ?? company.companyName,
    bankName: ex.bankDetails?.bankName ?? bankDef.bankName ?? "",
    branch: ex.bankDetails?.branch ?? bankDef.branch ?? "",
    accountNumber: ex.bankDetails?.accountNumber ?? bankDef.accountNumber ?? "",
    ifsc: ex.bankDetails?.ifsc ?? bankDef.ifsc ?? "",
    upiId: ex.bankDetails?.upiId ?? bankDef.upiId ?? qDef.upiId,
  };

  return {
    company,
    client,
    quote,
    introGreeting: ex.introGreeting ?? `Dear ${clientName || "Client"},`,
    introBody: ex.introBody ?? "Please find below the quotation as requested by you.",
    rooms,
    selectedBoqIds: ex.selectedBoqIds ?? [],
    discount,
    gstPercent,
    gstNote: ex.gstNote ?? DEFAULT_GST_NOTE,
    paymentSchedule: reconciled.stages,
    bankDetails,
    scopeNotes: ex.scopeNotes ?? qDef.defaultScopeNotes,
    termsAndConditions:
      ex.termsAndConditions && ex.termsAndConditions.length > 0
        ? ex.termsAndConditions
        : [...qDef.defaultTermsAndConditions],
    signature: {
      companySignatoryLabel: ex.signature?.companySignatoryLabel ?? "Authorised Signatory",
      companySignatoryName: ex.signature?.companySignatoryName ?? qDef.defaultSignatoryName,
      companySignatureUrl: ex.signature?.companySignatureUrl ?? input.signatureUrl ?? null,
      clientAcceptedLabel: ex.signature?.clientAcceptedLabel ?? "Accepted by (Client)",
      clientSignatoryCaption: ex.signature?.clientSignatoryCaption ?? "Signature, Name & Date",
    },
    footerNote: ex.footerNote ?? qDef.defaultFooterNote,
    manualBaseValue,
  };
}
