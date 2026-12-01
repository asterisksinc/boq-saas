import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  buildCompleteQuotationData,
  buildDefaultQuotationDefaults,
  calculateQuotationFinancials,
  mapBoqRoomsToQuotationSummary,
} from "./calculations";
import type {
  QuotationBankDetails,
  QuotationClientInfo,
  QuotationCompanyInfo,
  QuotationData,
  QuotationDefaults,
  QuotationRoomSummaryRow,
} from "./types";

export interface ProposalMetaSummary {
  proposalTitle?: string | null;
  quotationNumber?: string | null;
  quotationDate?: string | null;
  validTill?: string | null;
  priceVersion?: string | null;
  preparedBy?: string | null;
  revisionNumber?: string | null;
  parentProposalId?: string | null;
  clientContact?: string | null;
  clientEmail?: string | null;
  propertyName?: string | null;
  configuration?: string | null;
  siteLocation?: string | null;
  subtotal?: number | null;
  discountAmount?: number | null;
  taxPercent?: number | null;
  taxAmount?: number | null;
  grandTotal?: number | null;
  displayStatus?: string | null;
  boqIds?: string[];
}

export function isMissingProposalColumnError(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  const msg = String(error.message || "").toLowerCase();
  return (
    error.code === "42703" ||
    error.code === "PGRST204" ||
    error.code === "23514" ||
    msg.includes("column") ||
    msg.includes("does not exist") ||
    msg.includes("could not find")
  );
}

export interface ResolvedWorkspaceQuotationContext {
  companyDefaults: QuotationCompanyInfo;
  bankDefaults: QuotationBankDetails;
  quotationDefaults: QuotationDefaults;
  preparedBy: string;
  signatureUrl: string | null;
  advanced: Record<string, unknown>;
  boqCosting: Record<string, unknown>;
  proposalMetaById: Record<string, ProposalMetaSummary>;
}

export async function resolveWorkspaceQuotationContext(
  supabase: SupabaseClient,
  workspaceId: string,
  userId?: string | null
): Promise<ResolvedWorkspaceQuotationContext> {
  const [wsRes, wpRes, settingsRes, userProfRes] = await Promise.all([
    supabase.from("workspaces").select("id,name,currency,country").eq("id", workspaceId).maybeSingle(),
    supabase.from("workspace_profiles").select("*").eq("workspace_id", workspaceId).maybeSingle(),
    supabase.from("workspace_settings").select("branding,boq_costing,advanced").eq("workspace_id", workspaceId).maybeSingle(),
    userId
      ? supabase.from("user_profiles").select("display_name").eq("user_id", userId).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const ws = (wsRes.data ?? {}) as Record<string, unknown>;
  const wp = (wpRes.data ?? {}) as Record<string, unknown>;
  const settingsData = (settingsRes.data ?? {}) as Record<string, unknown>;
  const branding = (settingsData.branding ?? {}) as Record<string, unknown>;
  const boqCosting = (settingsData.boq_costing ?? {}) as Record<string, unknown>;
  const advanced = (settingsData.advanced ?? {}) as Record<string, unknown>;
  const businessInfo = ((boqCosting.businessInfo || boqCosting.business_info || {}) as Record<string, unknown>);
  const taxInfo = ((boqCosting.taxInfo || boqCosting.tax_info || {}) as Record<string, unknown>);

  const storedProposalDefaults = (boqCosting.proposalDefaults ?? {}) as Partial<QuotationDefaults>;
  const defaultTaxPct =
    storedProposalDefaults.defaultGstPercent ??
    (typeof boqCosting.defaultTaxPercent === "number" ? boqCosting.defaultTaxPercent : 18);

  const quotationDefaults = buildDefaultQuotationDefaults({
    ...storedProposalDefaults,
    defaultGstPercent: defaultTaxPct,
    tagline:
      storedProposalDefaults.tagline ||
      String(businessInfo.businessType || "") ||
      "Interior Design & Turnkey Execution",
  });

  const companyName = String(
    storedProposalDefaults.company?.companyName ||
      businessInfo.tradeName ||
      businessInfo.legalName ||
      branding.companyName ||
      ws.name ||
      "Your Company Name"
  );

  const addrParts = [
    wp.address ? String(wp.address) : "",
    wp.state ? String(wp.state) : "",
    wp.postal_code ? String(wp.postal_code) : "",
  ].filter(Boolean);

  const companyDefaults: QuotationCompanyInfo = {
    logoUrl: String(branding.primaryLogo || branding.logoUrl || branding.lightLogo || wp.logo_url || "") || null,
    companyName,
    tagline: String(storedProposalDefaults.company?.tagline || quotationDefaults.tagline || ""),
    address: String(storedProposalDefaults.company?.address || addrParts.join(", ") || ""),
    phone: String(storedProposalDefaults.company?.phone || wp.phone || ""),
    email: String(storedProposalDefaults.company?.email || wp.business_email || ""),
    website: String(storedProposalDefaults.company?.website || wp.website || ""),
    gstin: String(
      storedProposalDefaults.company?.gstin ||
        taxInfo.gstin ||
        businessInfo.gstNumber ||
        wp.tax_id ||
        ""
    ),
  };

  const bankDefaults: QuotationBankDetails = {
    accountName: String(
      storedProposalDefaults.bankDetails?.accountName ||
        businessInfo.tradeName ||
        businessInfo.legalName ||
        companyName
    ),
    bankName: String(storedProposalDefaults.bankDetails?.bankName || businessInfo.bankName || ""),
    branch: String(storedProposalDefaults.bankDetails?.branch || businessInfo.branch || ""),
    accountNumber: String(storedProposalDefaults.bankDetails?.accountNumber || businessInfo.accountNumber || ""),
    ifsc: String(storedProposalDefaults.bankDetails?.ifsc || businessInfo.ifscCode || ""),
    upiId: String(storedProposalDefaults.bankDetails?.upiId || quotationDefaults.upiId || ""),
  };

  const preparedBy = String(
    (userProfRes.data as { display_name?: string } | null)?.display_name || ""
  );

  const signatureUrl = String(branding.signature || "") || null;
  const proposalMetaById = (
    advanced.proposalMetaById && typeof advanced.proposalMetaById === "object"
      ? advanced.proposalMetaById
      : {}
  ) as Record<string, ProposalMetaSummary>;

  return {
    companyDefaults,
    bankDefaults,
    quotationDefaults,
    preparedBy,
    signatureUrl,
    advanced,
    boqCosting,
    proposalMetaById,
  };
}

export async function generateNextQuotationNumber(
  supabase: SupabaseClient,
  workspaceId: string,
  prefix = "QT"
): Promise<string> {
  const { count } = await supabase
    .from("proposals")
    .select("id", { count: "exact", head: true })
    .eq("workspace_id", workspaceId);
  const seq = String((count ?? 0) + 1).padStart(3, "0");
  const cleanPrefix = (prefix || "QT").replace(/[^A-Za-z0-9-]/g, "");
  return `${cleanPrefix}-${seq}`;
}

export async function fetchBoqQuotationRooms(
  supabase: SupabaseClient,
  workspaceId: string,
  boqIds: string[]
): Promise<{
  rooms: QuotationRoomSummaryRow[];
  projectDetails: {
    projectId: string | null;
    projectName: string;
    clientName: string;
    contactNumber: string;
    email: string;
    siteLocation: string;
    configuration: string;
  } | null;
  sourceLabel: string | null;
}> {
  const uniqueBoqIds = Array.from(new Set(boqIds.filter(Boolean)));
  if (uniqueBoqIds.length === 0) {
    return { rooms: [], projectDetails: null, sourceLabel: null };
  }

  const [boqsRes, roomsRes, catsRes, itemsRes] = await Promise.all([
    supabase
      .from("boqs")
      .select("id,project_id,boq_number,version,tax_percent")
      .eq("workspace_id", workspaceId)
      .in("id", uniqueBoqIds)
      .is("archived_at", null),
    supabase
      .from("boq_rooms")
      .select("id,boq_id,name,description,sort_order")
      .eq("workspace_id", workspaceId)
      .in("boq_id", uniqueBoqIds)
      .order("sort_order"),
    supabase
      .from("boq_categories")
      .select("id,boq_id,room_id,name,description,sort_order")
      .eq("workspace_id", workspaceId)
      .in("boq_id", uniqueBoqIds)
      .order("sort_order"),
    supabase
      .from("boq_items")
      .select("id,boq_id,room_id,category_id,name,description,unit,quantity,rate,waste_percent,tax_percent,amount,sort_order")
      .eq("workspace_id", workspaceId)
      .in("boq_id", uniqueBoqIds)
      .order("sort_order"),
  ]);

  const boqRows = (boqsRes.data ?? []) as Array<Record<string, unknown>>;
  if (boqRows.length === 0) {
    return { rooms: [], projectDetails: null, sourceLabel: null };
  }

  const primaryBoq = boqRows[0];
  let projectDetails: {
    projectId: string | null;
    projectName: string;
    clientName: string;
    contactNumber: string;
    email: string;
    siteLocation: string;
    configuration: string;
  } | null = null;

  if (primaryBoq.project_id) {
    const { data: proj } = await supabase
      .from("projects")
      .select("id,name,client_name,client_contact,client_email,location,project_type")
      .eq("workspace_id", workspaceId)
      .eq("id", String(primaryBoq.project_id))
      .maybeSingle();
    if (proj) {
      projectDetails = {
        projectId: String(proj.id),
        projectName: String(proj.name || ""),
        clientName: String(proj.client_name || ""),
        contactNumber: String(proj.client_contact || ""),
        email: String(proj.client_email || ""),
        siteLocation: String(proj.location || ""),
        configuration: String(proj.project_type || ""),
      };
    }
  }

  const roomRows = (roomsRes.data ?? []) as Array<Record<string, unknown>>;
  const catRows = (catsRes.data ?? []) as Array<Record<string, unknown>>;
  const itemRows = (itemsRes.data ?? []) as Array<Record<string, unknown>>;

  const allMappedRooms: QuotationRoomSummaryRow[] = [];
  for (const b of boqRows) {
    const bId = String(b.id);
    const bNum = String(b.boq_number || "");
    const bRooms = roomRows
      .filter((r) => String(r.boq_id) === bId)
      .map((r) => ({
        ...r,
        categories: catRows
          .filter((c) => String(c.room_id) === String(r.id))
          .map((c) => ({
            ...c,
            items: itemRows.filter((i) => String(i.category_id) === String(c.id)),
          })),
      }));
    const mapped = mapBoqRoomsToQuotationSummary(bRooms, bId, bNum);
    if (boqRows.length > 1 && bNum) {
      for (const mr of mapped) {
        mr.roomName = `${mr.roomName} (${bNum})`;
      }
    }
    allMappedRooms.push(...mapped);
  }

  const sourceLabel = boqRows
    .map((b) => `${b.boq_number || "BOQ"}${b.version ? ` - ${b.version}` : ""}`)
    .join(", ");

  return { rooms: allMappedRooms, projectDetails, sourceLabel };
}

export async function fetchProjectClientDefaults(
  supabase: SupabaseClient,
  workspaceId: string,
  projectId?: string | null
): Promise<Partial<QuotationClientInfo>> {
  if (!projectId) return {};
  const { data: proj } = await supabase
    .from("projects")
    .select("name,client_name,client_contact,client_email,location,project_type")
    .eq("workspace_id", workspaceId)
    .eq("id", projectId)
    .maybeSingle();
  if (!proj) return {};
  return {
    clientName: String(proj.client_name || ""),
    contactNumber: String(proj.client_contact || ""),
    email: String(proj.client_email || ""),
    propertyName: String(proj.name || ""),
    configuration: String(proj.project_type || ""),
    siteLocation: String(proj.location || ""),
  };
}

function quotationStoragePath(workspaceId: string, proposalId: string): string {
  return `${workspaceId}/proposals/${proposalId}/quotation.json`;
}

export async function loadProposalQuotationSnapshot(
  workspaceId: string,
  proposalId: string,
  row?: Record<string, unknown>
): Promise<Partial<QuotationData> | null> {
  if (row?.quotation_data && typeof row.quotation_data === "object") {
    return row.quotation_data as Partial<QuotationData>;
  }
  try {
    const admin = createSupabaseAdminClient();
    const { data, error } = await admin.storage
      .from("workspace-documents")
      .download(quotationStoragePath(workspaceId, proposalId));
    if (error || !data) return null;
    const text = await data.text();
    const parsed = JSON.parse(text);
    if (parsed && typeof parsed === "object") {
      return parsed as Partial<QuotationData>;
    }
  } catch {
    return null;
  }
  return null;
}

export async function saveProposalQuotationSnapshot(
  workspaceId: string,
  proposalId: string,
  userId: string,
  quotationData: QuotationData,
  metaSummary: ProposalMetaSummary
): Promise<void> {
  const admin = createSupabaseAdminClient();
  const payloadBytes = Buffer.from(JSON.stringify(quotationData), "utf8");

  try {
    await admin.storage
      .from("workspace-documents")
      .upload(quotationStoragePath(workspaceId, proposalId), payloadBytes, {
        contentType: "application/json",
        upsert: true,
      });
  } catch (err) {
    console.error("Failed to store quotation snapshot in storage:", err);
  }

  try {
    const existing = await admin
      .from("workspace_settings")
      .select("advanced")
      .eq("workspace_id", workspaceId)
      .maybeSingle();
    const curAdv = ((existing.data?.advanced ?? {}) as Record<string, unknown>);
    const curMap = (
      curAdv.proposalMetaById && typeof curAdv.proposalMetaById === "object"
        ? (curAdv.proposalMetaById as Record<string, ProposalMetaSummary>)
        : {}
    );
    const updatedMap = {
      ...curMap,
      [proposalId]: {
        ...(curMap[proposalId] || {}),
        ...metaSummary,
      },
    };
    const updatedAdv = {
      ...curAdv,
      proposalMetaById: updatedMap,
    };

    if (existing.data) {
      await admin
        .from("workspace_settings")
        .update({ advanced: updatedAdv, updated_by: userId, updated_at: new Date().toISOString() })
        .eq("workspace_id", workspaceId);
    } else {
      await admin.from("workspace_settings").insert({
        workspace_id: workspaceId,
        advanced: updatedAdv,
        updated_by: userId,
      });
    }
  } catch (err) {
    console.error("Failed to store proposal meta index:", err);
  }
}

export async function updateProposalMetaStatus(
  workspaceId: string,
  proposalId: string,
  userId: string,
  displayStatus: string
): Promise<void> {
  const admin = createSupabaseAdminClient();
  try {
    const existing = await admin
      .from("workspace_settings")
      .select("advanced")
      .eq("workspace_id", workspaceId)
      .maybeSingle();
    const curAdv = ((existing.data?.advanced ?? {}) as Record<string, unknown>);
    const curMap = (
      curAdv.proposalMetaById && typeof curAdv.proposalMetaById === "object"
        ? (curAdv.proposalMetaById as Record<string, ProposalMetaSummary>)
        : {}
    );
    const updatedAdv = {
      ...curAdv,
      proposalMetaById: {
        ...curMap,
        [proposalId]: {
          ...(curMap[proposalId] || {}),
          displayStatus,
        },
      },
    };
    if (existing.data) {
      await admin
        .from("workspace_settings")
        .update({ advanced: updatedAdv, updated_by: userId, updated_at: new Date().toISOString() })
        .eq("workspace_id", workspaceId);
    } else {
      await admin.from("workspace_settings").insert({
        workspace_id: workspaceId,
        advanced: updatedAdv,
        updated_by: userId,
      });
    }
  } catch {}
}

export function deriveProposalDisplayStatus(
  rawStatus: string | null | undefined,
  viewCount: number,
  validTill: string | null | undefined,
  metaDisplayStatus?: string | null
): string {
  const base = String(metaDisplayStatus || rawStatus || "draft").toLowerCase();
  const today = new Date().toISOString().slice(0, 10);

  if (["draft", "accepted", "approved", "won", "rejected", "lost", "revisions", "expired"].includes(base)) {
    return base;
  }

  if ((base === "sent" || base === "viewed") && validTill && validTill < today) {
    return "expired";
  }

  if (base === "sent" && viewCount > 0) {
    return "viewed";
  }

  return base;
}

export async function resolveFullQuotationForProposalRow(
  supabase: SupabaseClient,
  workspaceId: string,
  userId: string,
  row: Record<string, unknown>,
  meta?: ProposalMetaSummary | null
): Promise<QuotationData> {
  const [ctx, snapshot, projectClientDefaults] = await Promise.all([
    resolveWorkspaceQuotationContext(supabase, workspaceId, userId),
    loadProposalQuotationSnapshot(workspaceId, String(row.id), row),
    fetchProjectClientDefaults(supabase, workspaceId, row.project_id ? String(row.project_id) : null),
  ]);

  let boqRooms: QuotationRoomSummaryRow[] = [];
  if ((!snapshot?.rooms || snapshot.rooms.length === 0) && row.source_type === "boq" && row.source_id) {
    const boqFetch = await fetchBoqQuotationRooms(supabase, workspaceId, [String(row.source_id)]);
    boqRooms = boqFetch.rooms;
  }

  const mergedExisting: Partial<QuotationData> = {
    ...(snapshot || {}),
    client: {
      clientName: String(row.client_name || snapshot?.client?.clientName || ""),
      contactNumber: String(row.client_contact || meta?.clientContact || snapshot?.client?.contactNumber || projectClientDefaults.contactNumber || ""),
      email: String(row.client_email || meta?.clientEmail || snapshot?.client?.email || projectClientDefaults.email || ""),
      propertyName: String(row.property_name || meta?.propertyName || snapshot?.client?.propertyName || projectClientDefaults.propertyName || row.project_name || ""),
      configuration: String(row.configuration || meta?.configuration || snapshot?.client?.configuration || projectClientDefaults.configuration || ""),
      siteLocation: String(row.site_location || meta?.siteLocation || snapshot?.client?.siteLocation || projectClientDefaults.siteLocation || ""),
    },
    quote: {
      quotationNumber: String(row.quotation_number || meta?.quotationNumber || snapshot?.quote?.quotationNumber || row.proposal_code || ""),
      quotationDate: String(row.quotation_date || meta?.quotationDate || snapshot?.quote?.quotationDate || String(row.created_at || "").slice(0, 10) || new Date().toISOString().slice(0, 10)),
      validTill: String(row.valid_till || meta?.validTill || snapshot?.quote?.validTill || row.expiry_date || ""),
      priceVersion: String(row.price_version || meta?.priceVersion || snapshot?.quote?.priceVersion || ctx.quotationDefaults.defaultPriceVersion),
      preparedBy: String(row.prepared_by || meta?.preparedBy || snapshot?.quote?.preparedBy || ctx.preparedBy),
      revisionNumber: String(row.revision_number || meta?.revisionNumber || snapshot?.quote?.revisionNumber || "R0"),
      proposalTitle: String(row.proposal_title || meta?.proposalTitle || snapshot?.quote?.proposalTitle || (row.project_name ? `Interior Works - ${row.project_name}` : "Interior Works Quotation")),
    },
    rooms: snapshot?.rooms && snapshot.rooms.length > 0 ? snapshot.rooms : boqRooms,
  };

  return buildCompleteQuotationData({
    existing: mergedExisting,
    proposal: {
      proposalCode: String(row.proposal_code || ""),
      projectName: String(row.project_name || ""),
      clientName: String(row.client_name || ""),
      proposedValue: Number(row.proposed_value || 0),
      expiryDate: row.expiry_date ? String(row.expiry_date) : null,
      scopeItems: Array.isArray(row.scope_items) ? (row.scope_items as string[]) : [],
      internalNotes: row.internal_notes ? String(row.internal_notes) : null,
      createdAt: row.created_at ? String(row.created_at) : null,
    },
    companyDefaults: ctx.companyDefaults,
    clientDefaults: projectClientDefaults,
    bankDefaults: ctx.bankDefaults,
    quotationDefaults: ctx.quotationDefaults,
    preparedBy: ctx.preparedBy,
    signatureUrl: ctx.signatureUrl,
  });
}

export function buildProposalDto(
  row: Record<string, unknown>,
  meta?: ProposalMetaSummary | null,
  quotationData?: QuotationData | null
) {
  const validTill = (row.valid_till || meta?.validTill || row.expiry_date || quotationData?.quote?.validTill || null) as string | null;
  const viewCount = Number(row.view_count || 0);
  const status = deriveProposalDisplayStatus(
    row.status ? String(row.status) : "draft",
    viewCount,
    validTill,
    meta?.displayStatus
  );

  const financials = quotationData
    ? calculateQuotationFinancials(
        quotationData.rooms,
        quotationData.discount,
        quotationData.gstPercent,
        quotationData.manualBaseValue
      )
    : null;

  return {
    id: row.id,
    proposalCode: row.proposal_code,
    quotationNumber: row.quotation_number || meta?.quotationNumber || quotationData?.quote?.quotationNumber || row.proposal_code,
    proposalTitle: row.proposal_title || meta?.proposalTitle || quotationData?.quote?.proposalTitle || row.project_name,
    revisionNumber: row.revision_number || meta?.revisionNumber || quotationData?.quote?.revisionNumber || "R0",
    quotationDate: row.quotation_date || meta?.quotationDate || quotationData?.quote?.quotationDate || (row.created_at ? String(row.created_at).slice(0, 10) : null),
    validTill,
    priceVersion: row.price_version || meta?.priceVersion || quotationData?.quote?.priceVersion || null,
    preparedBy: row.prepared_by || meta?.preparedBy || quotationData?.quote?.preparedBy || null,
    parentProposalId: row.parent_proposal_id || meta?.parentProposalId || null,
    projectId: row.project_id,
    projectName: row.project_name,
    clientName: row.client_name,
    clientContact: row.client_contact || meta?.clientContact || quotationData?.client?.contactNumber || null,
    clientEmail: row.client_email || meta?.clientEmail || quotationData?.client?.email || null,
    propertyName: row.property_name || meta?.propertyName || quotationData?.client?.propertyName || row.project_name,
    configuration: row.configuration || meta?.configuration || quotationData?.client?.configuration || null,
    siteLocation: row.site_location || meta?.siteLocation || quotationData?.client?.siteLocation || null,
    sourceType: row.source_type,
    sourceId: row.source_id,
    sourceLabel: row.source_label,
    subtotal: row.subtotal != null ? Number(row.subtotal) : (meta?.subtotal ?? financials?.totalQuoteValue ?? null),
    discountAmount: row.discount_amount != null ? Number(row.discount_amount) : (meta?.discountAmount ?? financials?.totalDiscount ?? 0),
    taxPercent: row.tax_percent != null ? Number(row.tax_percent) : (meta?.taxPercent ?? quotationData?.gstPercent ?? 18),
    taxAmount: row.tax_amount != null ? Number(row.tax_amount) : (meta?.taxAmount ?? financials?.gstAmount ?? null),
    proposedValue: Number(row.proposed_value ?? meta?.grandTotal ?? financials?.grandTotal ?? 0),
    currency: row.currency,
    expiryDate: validTill || row.expiry_date,
    internalNotes: row.internal_notes,
    scopeItems: row.scope_items ?? [],
    status,
    viewCount,
    sentAt: row.sent_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    ...(quotationData ? { quotationData } : {}),
  };
}

export async function saveWorkspaceProposalDefaults(
  workspaceId: string,
  userId: string,
  patch: Record<string, unknown>
): Promise<QuotationDefaults> {
  const admin = createSupabaseAdminClient();
  const existing = await admin
    .from("workspace_settings")
    .select("boq_costing")
    .eq("workspace_id", workspaceId)
    .maybeSingle();

  const curBoqCosting = ((existing.data?.boq_costing ?? {}) as Record<string, unknown>);
  const curProposalDefaults = ((curBoqCosting.proposalDefaults ?? {}) as Partial<QuotationDefaults>);

  const mergedDefaults = buildDefaultQuotationDefaults({
    ...curProposalDefaults,
    ...(patch as Partial<QuotationDefaults>),
    bankDetails: {
      ...(curProposalDefaults.bankDetails || {}),
      ...((patch.bankDetails as Partial<QuotationBankDetails>) || {}),
    },
  });

  const nextBoqCosting: Record<string, unknown> = {
    ...curBoqCosting,
    proposalDefaults: mergedDefaults,
  };

  // Also sync bank details back into businessInfo if provided
  if (patch.bankDetails && typeof patch.bankDetails === "object") {
    const b = patch.bankDetails as Record<string, unknown>;
    const curBiz = ((curBoqCosting.businessInfo || curBoqCosting.business_info || {}) as Record<string, unknown>);
    const nextBiz = {
      ...curBiz,
      ...(b.bankName !== undefined ? { bankName: b.bankName } : {}),
      ...(b.branch !== undefined ? { branch: b.branch } : {}),
      ...(b.accountNumber !== undefined ? { accountNumber: b.accountNumber } : {}),
      ...(b.ifsc !== undefined ? { ifscCode: b.ifsc } : {}),
    };
    nextBoqCosting.businessInfo = nextBiz;
    nextBoqCosting.business_info = nextBiz;
  }

  if (existing.data) {
    await admin
      .from("workspace_settings")
      .update({ boq_costing: nextBoqCosting, updated_by: userId, updated_at: new Date().toISOString() })
      .eq("workspace_id", workspaceId);
  } else {
    await admin.from("workspace_settings").insert({
      workspace_id: workspaceId,
      boq_costing: nextBoqCosting,
      updated_by: userId,
    });
  }

  return mergedDefaults;
}
