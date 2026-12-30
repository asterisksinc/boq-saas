
import { z } from "zod";

const email = z
  .string()
  .trim()
  .email()
  .transform((value) => value.toLowerCase());

const password = z.string().min(10).max(128);

export const registerSchema = z
  .object({
    email,
    password,
    displayName: z.string().trim().min(1).max(120).optional(),
    companyName: z.string().trim().min(1).max(160).optional(),
    termsAccepted: z.literal(true).optional(),
  })
  .strict();

export const loginSchema = z.union([
  z.object({ email }).strict(),

  z
    .object({
      email,
      otp: z
        .string()
        .trim()
        .regex(/^\d{6}$/, "OTP must be a 6-digit code."),
    })
    .strict(),

  z
    .object({
      email,
      password: z.string().min(1).max(128),
    })
    .strict(),
]);

export const forgotPasswordSchema = z
  .object({
    email,
  })
  .strict();

export const resetPasswordSchema = z
  .object({
    code: z.string().min(1),
    password,
  })
  .strict();

export const verifyEmailSchema = z
  .object({
    tokenHash: z.string().min(1),
    type: z.enum(["email", "signup", "email_change"]),
  })
  .strict();

export const verifyEmailOtpSchema = z
  .object({
    email,
    otp: z
      .string()
      .trim()
      .regex(/^\d{6}$/, "OTP must be a 6-digit code."),
  })
  .strict();

export const resendVerificationSchema = z
  .object({
    email,
  })
  .strict();

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1),
    newPassword: password,
  })
  .strict();

export const userPatchSchema = z
  .object({
    displayName: z.string().trim().min(1).max(120).nullable().optional(),
    avatarUrl: z.string().trim().nullable().optional(),
    jobTitle: z.string().trim().max(120).nullable().optional(),
    department: z.string().trim().max(120).nullable().optional(),
    phone: z.string().trim().max(40).nullable().optional(),
  })
  .strict();

export const preferencesPatchSchema = z
  .object({
    timezone: z.string().trim().min(1).max(80).optional(),
    locale: z.string().trim().min(2).max(20).optional(),
    dateFormat: z.string().trim().min(1).max(40).optional(),
    currencyDisplay: z.string().trim().min(1).max(40).optional(),
    theme: z.enum(["light", "dark", "system"]).optional(),
    density: z.enum(["comfortable", "compact"]).optional(),
    landingPage: z.string().trim().min(1).max(80).optional(),
    projectView: z.enum(["table", "card", "board"]).optional(),
    emailDigest: z.string().trim().min(1).max(40).optional(),
    date_format: z.string().trim().min(1).max(40).optional(),
    currency_display: z.string().trim().min(1).max(40).optional(),
    landing_page: z.string().trim().min(1).max(80).optional(),
    project_view: z.enum(["table", "card", "board"]).optional(),
    email_digest: z.string().trim().min(1).max(40).optional(),
  })
  .strict();

export const onboardingPatchSchema = z
  .object({
    currentStep: z.string().trim().min(1).max(80).optional(),

    completedSteps: z
      .array(z.string().trim().min(1).max(80))
      .max(50)
      .optional(),

    skippedSteps: z
      .array(z.string().trim().min(1).max(80))
      .max(50)
      .optional(),

    status: z.enum(["not_started", "in_progress", "completed"]).optional(),

    workspace: z
      .object({
        name: z.string().trim().min(1).max(160).optional(),
        businessType: z.string().trim().max(100).optional(),
        customBusinessType: z.string().trim().max(100).nullable().optional(),
        teamSize: z.string().trim().max(50).optional(),
      })
      .optional(),

    workflow: z
      .object({
        currency: z.string().trim().max(80).optional(),
        measurementSystem: z.string().trim().max(80).optional(),
        taxType: z.string().trim().max(80).optional(),
        defaultMarkup: z.union([z.string().trim().max(20), z.number()]).optional(),
        configuration: z.record(z.string(), z.unknown()).optional(),
      })
      .optional(),

    project: z
      .object({
        startingOption: z.string().trim().max(50).optional(),
        details: z.record(z.string(), z.unknown()).optional(),
      })
      .optional(),

    company: z
      .object({
        name: z.string().trim().min(1).max(160).optional(),
        logoUrl: z.string().url().max(2048).nullable().optional(),
        website: z.string().url().max(2048).nullable().optional(),
        businessEmail: z.string().email().nullable().optional(),
        phone: z.string().trim().max(40).nullable().optional(),
        address: z.string().trim().max(500).nullable().optional(),
        country: z.string().trim().max(80).nullable().optional(),
        currency: z
          .string()
          .trim()
          .regex(/^[A-Z]{3}$/)
          .optional(),
        taxId: z.string().trim().max(80).nullable().optional(),
        timezone: z.string().trim().min(1).max(80).optional(),
      })
      .strict()
      .optional(),
  })
  .strict();

const projectBaseSchema = z
  .object({
    name: z.string().trim().min(1).max(160),
    clientName: z.string().trim().min(1).max(160),
    projectType: z.string().trim().min(1).max(80),
    status: z.enum(["active", "planning", "in_progress", "on_hold", "completed"]).optional(),
    location: z.string().trim().max(240).optional(),
    clientContact: z.string().trim().max(40).nullable().optional(),
    clientEmail: z.string().trim().email().max(254).nullable().optional(),
    description: z.string().trim().max(5000).nullable().optional(),
    areaSqft: z.coerce.number().finite().positive().max(100_000_000).nullable().optional(),
    projectValue: z.coerce.number().finite().min(0).max(999_999_999_999_999).nullable().optional(),
    approvedBudget: z.coerce.number().finite().min(0).max(999_999_999_999_999).nullable().optional(),
    startDate: z.string().date().nullable().optional(),
    targetCompletionDate: z.string().date().nullable().optional(),
    assignedDesignerId: z.string().uuid().nullable().optional(),
    leadId: z.string().uuid().nullable().optional(),
    currentStageId: z.string().uuid().nullable().optional(),
    tags: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
    imageUrl: z.string().trim().max(2048).nullable().optional(),
    coverImage: z.string().trim().max(2048).nullable().optional(),
    metadata: z.record(z.string(), z.any()).optional(),
    propertyName: z.string().trim().max(160).nullable().optional(),
    address: z.string().trim().max(300).nullable().optional(),
    city: z.string().trim().max(100).nullable().optional(),
    state: z.string().trim().max(100).nullable().optional(),
    country: z.string().trim().max(100).nullable().optional(),
    postalCode: z.string().trim().max(20).nullable().optional(),
    siteAccessNotes: z.string().trim().max(2000).nullable().optional(),
    organization: z.string().trim().max(160).nullable().optional(),
    billingContact: z.string().trim().max(160).nullable().optional(),
    communicationPreference: z.string().trim().max(50).nullable().optional(),
    actualStartDate: z.string().date().nullable().optional(),
    currentPhase: z.string().trim().max(80).nullable().optional(),
    priority: z.string().trim().max(40).nullable().optional(),
    currency: z.string().trim().max(20).nullable().optional(),
    taxConfiguration: z.string().trim().max(80).nullable().optional(),
    targetMargin: z.coerce.number().finite().min(0).max(100).nullable().optional(),
    paymentTerms: z.string().trim().max(160).nullable().optional(),
    contractReference: z.string().trim().max(100).nullable().optional(),
    projectManager: z.string().trim().max(120).nullable().optional(),
    leadDesigner: z.string().trim().max(120).nullable().optional(),
    estimator: z.string().trim().max(120).nullable().optional(),
    procurementOwner: z.string().trim().max(120).nullable().optional(),
    financeOwner: z.string().trim().max(120).nullable().optional(),
    stage: z.string().trim().max(80).nullable().optional(),
    workflowStage: z.string().trim().max(80).nullable().optional(),
    stageId: z.string().trim().max(80).nullable().optional(),
  })
  .strict();

export const projectCreateSchema = projectBaseSchema.extend({
  status: z.enum(["active", "planning", "in_progress", "on_hold", "completed"]).default("planning"),
}).superRefine((value, ctx) => {
    if (value.startDate && value.targetCompletionDate && value.targetCompletionDate < value.startDate) {
      ctx.addIssue({ code: "custom", path: ["targetCompletionDate"], message: "Target completion cannot be before the start date." });
    }
  });

export const projectImportRowSchema = projectBaseSchema.extend({
  projectCode: z.string().trim().max(80).nullable().optional(),
  status: z.enum(["active", "planning", "in_progress", "on_hold", "completed"]).default("planning"),
}).superRefine((value, ctx) => {
  if (value.startDate && value.targetCompletionDate && value.targetCompletionDate < value.startDate) {
    ctx.addIssue({ code: "custom", path: ["targetCompletionDate"], message: "Target completion cannot be before the start date." });
  }
});

export const projectPatchSchema = projectBaseSchema.partial().strict().superRefine((value, ctx) => {
  if (Object.keys(value).length === 0) ctx.addIssue({ code: "custom", path: [], message: "At least one field is required." });
  if (value.startDate && value.targetCompletionDate && value.targetCompletionDate < value.startDate) {
    ctx.addIssue({ code: "custom", path: ["targetCompletionDate"], message: "Target completion cannot be before the start date." });
  }
});

export const projectWorkflowSchema = z.object({
  stageId: z.string().trim().max(80).optional(),
  workflowStage: z.string().trim().max(80).optional(),
  stage: z.string().trim().max(80).optional(),
}).refine((value) => Boolean(value.stageId || value.workflowStage || value.stage), {
  message: "Either stageId, workflowStage, or stage is required.",
});

export const projectStatusSchema = z.object({
  status: z.enum(["active", "planning", "in_progress", "on_hold", "completed"]),
}).strict();

export const projectRoomCreateSchema = z.object({
  name: z.string().trim().min(1).max(120),
  roomType: z.string().trim().min(1).max(80),
  length: z.coerce.number().finite().positive().max(100_000).nullable().optional(),
  width: z.coerce.number().finite().positive().max(100_000).nullable().optional(),
  height: z.coerce.number().finite().positive().max(100_000).nullable().optional(),
  unit: z.enum(["ft", "m"]).default("ft"),
  notes: z.string().trim().nullable().optional(),
  referenceImageUrl: z.string().trim().nullable().optional(),
  requirements: z.array(z.any()).optional(),
}).strict();

export const projectRoomPatchSchema = projectRoomCreateSchema.partial().strict().refine(
  (value) => Object.keys(value).length > 0,
  "At least one field is required.",
);

export const projectRoomRequirementCreateSchema = z.object({
  name: z.string().trim().min(1).max(120),
  category: z.string().trim().min(1).max(80).default("Storage"),
  length: z.coerce.number().finite().positive().max(100_000),
  depth: z.coerce.number().finite().positive().max(100_000).optional(),
  breadth: z.coerce.number().finite().positive().max(100_000).optional(),
  height: z.coerce.number().finite().positive().max(100_000),
  unit: z.string().trim().default("ft"),
  quantity: z.coerce.number().int().min(1).default(1),
  partitions: z.coerce.number().int().min(0).default(0),
  notes: z.string().trim().nullable().optional(),
  referenceImageUrl: z.string().trim().nullable().optional(),
  materialId: z.string().trim().nullable().optional(),
  materialName: z.string().trim().nullable().optional(),
  materialRate: z.coerce.number().finite().min(0).nullable().optional(),
  materialUnit: z.string().trim().nullable().optional(),
  materialCategory: z.string().trim().nullable().optional(),
  materialStatus: z.enum(["pending", "selected"]).optional(),
}).strict();

export const projectRoomRequirementPatchSchema = projectRoomRequirementCreateSchema.partial().strict().refine(
  (value) => Object.keys(value).length > 0,
  "At least one field is required.",
);

export const projectRoomRequirementMaterialSchema = z.object({
  materialId: z.string().trim().min(1),
  materialName: z.string().trim().min(1),
  materialRate: z.coerce.number().finite().min(0).optional(),
  materialUnit: z.string().trim().optional(),
  materialCategory: z.string().trim().optional(),
  spec: z.string().trim().optional(),
}).strict();

const money = z.coerce.number().finite().min(0).max(999_999_999_999_999);
const percent = z.coerce.number().finite().min(0).max(100);

export const boqCreateSchema = z.object({
  projectId: z.string().uuid(),
  assignedTo: z.string().uuid().nullable().optional(),
  method: z.enum(["blank", "template"]).default("blank"),
  templateId: z.string().uuid().nullable().optional(),
  markupPercent: percent.default(0),
  taxPercent: percent.default(18),
}).strict().superRefine((value, ctx) => {
  if (value.method === "template" && !value.templateId) ctx.addIssue({ code: "custom", path: ["templateId"], message: "templateId is required when method is template." });
});

export const boqPatchSchema = z.object({
  projectId: z.string().uuid().optional(),
  assignedTo: z.string().uuid().nullable().optional(),
  markupPercent: percent.optional(), taxPercent: percent.optional(),
  createRevision: z.boolean().optional(),
  revisionReason: z.string().trim().max(500).optional(),
}).strict().refine((value) => Object.keys(value).length > 0, "At least one field is required.");

export const boqStatusSchema = z.object({ status: z.enum(["draft", "in_review", "approved", "archived"]) }).strict();
export const boqRoomSchema = z.object({ name: z.string().trim().min(1).max(120), description: z.string().trim().max(1000).nullable().optional() }).strict();
export const boqCategorySchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(1000).nullable().optional(),
  subcategories: z.array(z.any()).optional(),
}).strict();
export const boqCategoryBulkSchema = z.object({ names: z.array(z.string().trim().min(1).max(120)).min(1).max(50) }).strict();
export const boqSubcategorySchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(1000).nullable().optional(),
  sortOrder: z.number().int().min(0).optional(),
}).strict();
export const boqItemSchema = z.object({
  name: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000).nullable().optional(),
  unit: z.string().trim().min(1).max(40),
  quantity: z.coerce.number().finite().positive().max(999_999_999),
  rate: money,
  wastePercent: percent.default(0),
  taxPercent: percent.default(18),
  sortOrder: z.number().int().min(0).optional(),
  subcategoryId: z.string().trim().nullable().optional(),
  subcategoryName: z.string().trim().nullable().optional(),
}).strict();
// Updates must not inherit the create defaults: zod 4 applies them even inside .partial()
export const boqItemPatchSchema = boqItemSchema.extend({ wastePercent: percent.optional(), taxPercent: percent.optional() }).partial().strict();
export const boqTemplateSchema = z.object({
  name: z.string().trim().min(1).max(160),
  boqId: z.string().uuid().optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
  businessType: z.string().trim().max(80).optional(),
  category: z.string().trim().max(80).optional(),
  projectType: z.string().trim().max(80).optional(),
  imageUrl: z.string().max(200000).nullable().optional(),
  team: z.string().trim().max(120).nullable().optional(),
  region: z.string().trim().max(120).nullable().optional(),
  rooms: z.any().optional(),
  snapshot: z.any().optional(),
  metadata: z.any().optional(),
}).strict();

export const boqTemplatePatchSchema = z.object({
  name: z.string().trim().min(1).max(160).optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
  status: z.string().trim().max(40).optional(),
  category: z.string().trim().max(80).optional(),
  projectType: z.string().trim().max(80).optional(),
  imageUrl: z.string().max(200000).nullable().optional(),
  metadata: z.record(z.string(), z.any()).optional(),
  snapshot: z.any().optional(),
  rooms: z.any().optional(),
}).strict();

const templateVisibility = z.literal("workspace");
const templateJson = z.record(z.string(), z.unknown());

export const projectTemplateCreateSchema = z.object({
  name: z.string().trim().min(1).max(160),
  description: z.string().trim().max(5000).nullable().optional(),
  businessType: z.string().trim().min(1).max(80),
  projectType: z.string().trim().min(1).max(80),
  team: z.string().trim().max(120).nullable().optional(),
  region: z.string().trim().max(120).nullable().optional(),
  visibility: templateVisibility.default("workspace"),
  imageUrl: z.string().url().max(2048).nullable().optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
  structure: templateJson.default({}),
  costingBoq: templateJson.default({}),
  workflow: templateJson.default({}),
  documents: z.array(templateJson).max(500).default([]),
}).strict();

export const projectTemplatePatchSchema = z.object({
  name: z.string().trim().min(1).max(160).optional(),
  description: z.string().trim().max(5000).nullable().optional(),
  businessType: z.string().trim().min(1).max(80).optional(),
  projectType: z.string().trim().min(1).max(80).optional(),
  team: z.string().trim().max(120).nullable().optional(),
  region: z.string().trim().max(120).nullable().optional(),
  visibility: templateVisibility.optional(),
  imageUrl: z.string().url().max(2048).nullable().optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
  status: z.enum(["draft", "active", "needs_review", "archived"]).optional(),
}).strict().refine((value) => Object.keys(value).length > 0, "At least one field is required.");

export const projectTemplateSectionSchema = z.object({ data: templateJson }).strict();

export const projectTemplateDocumentsSchema = z.object({
  documents: z.array(templateJson).max(500),
}).strict();

export const projectTemplateUseSchema = z.object({
  projectName: z.string().trim().min(1).max(160),
  clientName: z.string().trim().min(1).max(160),
  location: z.string().trim().max(240).nullable().optional(),
  startDate: z.string().date().nullable().optional(),
  targetCompletionDate: z.string().date().nullable().optional(),
}).strict().superRefine((value, ctx) => {
  if (value.startDate && value.targetCompletionDate && value.targetCompletionDate < value.startDate) {
    ctx.addIssue({ code: "custom", path: ["targetCompletionDate"], message: "Target completion cannot be before the start date." });
  }
});

export const projectTemplatePublishSchema = z.object({
  changeNote: z.string().trim().max(500).nullable().optional(),
}).strict();

export const organizationPatchSchema = z
  .object({
    companyName: z.string().trim().min(1).max(160).optional(),
    name: z.string().trim().min(1).max(160).optional(),
    legalEntityName: z.string().trim().max(160).nullable().optional(),
    website: z.string().url().max(2048).nullable().or(z.literal("")).optional(),
    primaryEmail: z.string().email().nullable().or(z.literal("")).optional(),
    businessEmail: z.string().email().nullable().or(z.literal("")).optional(),
    phone: z.string().trim().max(40).nullable().optional(),
    address: z.string().trim().max(500).nullable().optional(),
    country: z.string().trim().max(80).nullable().optional(),
    state: z.string().trim().max(80).nullable().optional(),
    postalCode: z.string().trim().max(40).nullable().optional(),
    currency: z.string().trim().regex(/^[A-Z]{3}$/).optional(),
    timezone: z.string().trim().min(1).max(80).optional(),
    fiscalYearStart: z.string().trim().max(40).optional(),
    taxId: z.string().trim().max(80).nullable().optional(),

    // Business Info fields
    legalName: z.string().trim().max(160).nullable().optional(),
    tradeName: z.string().trim().max(160).nullable().optional(),
    businessType: z.string().trim().max(120).nullable().optional(),
    registrationNumber: z.string().trim().max(100).nullable().optional(),
    gstNumber: z.string().trim().max(50).nullable().optional(),
    pan: z.string().trim().max(30).nullable().optional(),
    bankName: z.string().trim().max(160).nullable().optional(),
    accountNumber: z.string().trim().max(80).nullable().optional(),
    ifscCode: z.string().trim().max(40).nullable().optional(),
    branch: z.string().trim().max(160).nullable().optional(),
    paymentTerms: z.string().trim().max(100).nullable().optional(),

    // GST & Tax fields
    registeredUnderGst: z.boolean().optional(),
    gstin: z.string().trim().max(50).nullable().optional(),
    taxJurisdiction: z.string().trim().max(100).nullable().optional(),
    taxRegime: z.string().trim().max(100).nullable().optional(),
    cgstRate: z.coerce.number().finite().min(0).max(100).optional(),
    sgstRate: z.coerce.number().finite().min(0).max(100).optional(),
    igstRate: z.coerce.number().finite().min(0).max(100).optional(),
    cessRate: z.coerce.number().finite().min(0).max(100).optional(),
    taxDisplay: z.union([z.enum(["exclusive", "inclusive"]), z.string().trim().max(40), z.boolean()]).optional(),
    reverseCharge: z.boolean().optional(),
  })
  .strict();

export const settingsSectionSchema = z.object({ data: z.record(z.string(), z.unknown()) }).strict();

export const brandAssetTypeSchema = z.enum([
  "primaryLogo",
  "lightLogo",
  "darkLogo",
  "favicon",
  "signature",
]);

export const brandHexColorSchema = z
  .string()
  .trim()
  .regex(/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/, "Invalid HEX color format. Expected #RRGGBB or #RGB.");

export const brandColorsSchema = z
  .object({
    primary: brandHexColorSchema,
    secondary: brandHexColorSchema,
    accent: brandHexColorSchema,
    text: brandHexColorSchema,
  })
  .strict();

export const brandingSettingsPatchSchema = z
  .object({
    primaryLogo: z.string().url().nullable().optional(),
    lightLogo: z.string().url().nullable().optional(),
    darkLogo: z.string().url().nullable().optional(),
    favicon: z.string().url().nullable().optional(),
    signature: z.string().url().nullable().optional(),
    logoUrl: z.string().url().nullable().optional(),
    faviconUrl: z.string().url().nullable().optional(),
    companyName: z.string().trim().max(200).optional(),
    colors: brandColorsSchema.partial().optional(),
    primaryColor: brandHexColorSchema.optional(),
    secondaryColor: brandHexColorSchema.optional(),
    font: z.string().trim().min(1).max(100).optional(),
    buttonStyle: z.enum(["rounded", "square", "pill"]).optional(),
    documentSpacing: z.enum(["compact", "standard", "spacious"]).optional(),
    status: z.string().optional(),
  })
  .strict();

export const brandAssetDeleteSchema = z
  .object({
    assetType: brandAssetTypeSchema,
  })
  .strict();

export const billingContactSchema = z.object({ email: z.string().trim().email().max(254) }).strict();
export const paymentMethodSchema = z.object({
  brand: z.string().trim().min(1).max(40), last4: z.string().regex(/^\d{4}$/),
  expiryMonth: z.number().int().min(1).max(12).optional(), expiryYear: z.number().int().min(2020).max(2200).optional(),
}).strict();
export const subscriptionChangeSchema = z.object({ planCode: z.enum(["starter", "professional", "business", "enterprise"]), billingFrequency: z.enum(["monthly", "annual"]).default("monthly") }).strict();

export const activityStageSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  color: z.string().trim().max(40).nullable().optional(),
  terminalType: z.enum(["completed", "lost"]).nullable().optional(),
  sortOrder: z.coerce.number().int().min(0).max(1000).nullable().optional(),
  position: z.coerce.number().int().min(0).max(1000).nullable().optional(),
});
export const activityTaskSchema = z.object({
  name: z.string().trim().min(1).max(200), projectId: z.string().uuid(), stageId: z.string().uuid(),
  description: z.string().trim().max(5000).nullable().optional(), assignedTo: z.string().uuid().nullable().optional(), ownerId: z.string().uuid().nullable().optional(),
  dueDate: z.string().date().nullable().optional(), priority: z.enum(["low", "medium", "high", "critical"]).default("medium"),
  status: z.enum(["not_started", "in_progress", "blocked", "completed", "cancelled"]).default("not_started"),
  attachments: z.array(z.record(z.string(), z.unknown())).max(20).default([]),
}).strict();
// The create defaults are replaced here, or a status-only update would reset priority and attachments
export const activityTaskPatchSchema = activityTaskSchema.omit({ projectId: true }).extend({
  priority: z.enum(["low", "medium", "high", "critical"]).optional(),
  status: z.enum(["not_started", "in_progress", "blocked", "completed", "cancelled"]).optional(),
  attachments: z.array(z.record(z.string(), z.unknown())).max(20).optional(),
}).partial().strict().refine((value) => Object.keys(value).length > 0, "At least one field is required.");
export const activityApprovalSchema = z.object({
  name: z.string().trim().min(1).max(200), projectId: z.string().uuid(), stageId: z.string().uuid(),
  description: z.string().trim().max(5000).nullable().optional(), approverId: z.string().uuid().nullable().optional(), approverName: z.string().trim().max(160).nullable().optional(),
  dueDate: z.string().date(), status: z.enum(["draft", "sent", "in_review"]).default("draft"), attachments: z.array(z.record(z.string(), z.unknown())).max(20).default([]),
}).strict().refine((value) => value.approverId || value.approverName, { path: ["approverId"], message: "An approver is required." });
export const activityApprovalPatchSchema = z.object({
  name: z.string().trim().min(1).max(200).optional(), stageId: z.string().uuid().optional(), description: z.string().trim().max(5000).nullable().optional(),
  approverId: z.string().uuid().nullable().optional(), approverName: z.string().trim().max(160).nullable().optional(), dueDate: z.string().date().optional(),
  status: z.enum(["draft", "sent", "in_review", "cancelled"]).optional(), attachments: z.array(z.record(z.string(), z.unknown())).max(20).optional(),
}).strict().refine((value) => Object.keys(value).length > 0, "At least one field is required.");
export const approvalDecisionSchema = z.object({ decision: z.enum(["approved", "changes_required", "rejected"]), comment: z.string().trim().max(5000).optional() }).strict();
export const clientBoqDecisionSchema = z.object({
  action: z.enum([
    "APPROVE",
    "REQUEST_MINOR_REVISION",
    "REQUEST_MAJOR_REVISION",
    "REJECT",
    "approve",
    "revise_minor",
    "revise_major",
    "reject",
  ]),
  version: z.string().trim().min(1).max(50),
  confirmation: z.boolean().optional(),
  comments: z.string().trim().max(5000).optional(),
  reason: z.string().trim().max(5000).optional(),
}).strict().superRefine((val, ctx) => {
  const normAction = val.action.toUpperCase();
  if (normAction === "APPROVE") {
    if (val.confirmation !== true) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Confirmation is required before approving the BOQ.",
        path: ["confirmation"],
      });
    }
  } else if (normAction === "REQUEST_MINOR_REVISION" || normAction === "REVISE_MINOR") {
    if (!val.comments || val.comments.trim().length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Revision comments are required.",
        path: ["comments"],
      });
    }
  } else if (normAction === "REQUEST_MAJOR_REVISION" || normAction === "REVISE_MAJOR") {
    if (!val.comments || val.comments.trim().length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Revision comments are required.",
        path: ["comments"],
      });
    }
  } else if (normAction === "REJECT") {
    const text = val.reason?.trim() || val.comments?.trim();
    if (!text) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "A meaningful reason for rejection is required.",
        path: ["reason"],
      });
    }
  }
});
export const activityCommentSchema = z.object({ body: z.string().trim().min(1).max(5000), attachments: z.array(z.record(z.string(), z.unknown())).max(10).default([]) }).strict();

export const articleFeedbackSchema = z.object({ helpful: z.boolean() }).strict();
export const supportTicketSchema = z.object({
  issueType: z.string().trim().min(1).max(80),
  subject: z.string().trim().min(1).max(200),
  description: z.string().trim().min(1).max(15000),
  priority: z.enum(["low", "normal", "high", "urgent"]).default("normal"),
  status: z.enum(["draft", "open"]).default("open"),
  projectId: z.string().uuid().nullable().optional(),
  projectName: z.string().trim().max(200).nullable().optional(),
  relatedRecord: z.string().trim().max(300).nullable().optional(),
  browserDevice: z.string().trim().max(300).nullable().optional(),
  businessImpact: z.string().trim().max(5000).nullable().optional(),
  attemptedAction: z.string().trim().max(5000).nullable().optional(),
  attachments: z.array(z.record(z.string(), z.unknown())).max(20).optional(),
}).strict();
export const supportTicketPatchSchema = z.object({
  status: z.enum(["draft", "open", "in_progress", "waiting_on_user", "resolved", "closed"]).optional(),
  issueType: z.string().trim().min(1).max(80).optional(),
  subject: z.string().trim().min(1).max(200).optional(),
  description: z.string().trim().min(1).max(15000).optional(),
  priority: z.enum(["low", "normal", "high", "urgent"]).optional(),
  projectId: z.string().uuid().nullable().optional(),
  projectName: z.string().trim().max(200).nullable().optional(),
  relatedRecord: z.string().trim().max(300).nullable().optional(),
  browserDevice: z.string().trim().max(300).nullable().optional(),
  businessImpact: z.string().trim().max(5000).nullable().optional(),
  attemptedAction: z.string().trim().max(5000).nullable().optional(),
  attachments: z.array(z.record(z.string(), z.unknown())).max(20).optional(),
}).strict().refine((value) => Object.keys(value).length > 0, "At least one field is required.");

export const costingCategorySchema = z.object({
  name: z.string().trim().min(1).max(120), code: z.string().trim().min(1).max(40).regex(/^[A-Za-z0-9-]+$/).optional(),
  parentId: z.string().uuid().nullable().optional(), defaultUnit: z.string().trim().min(1).max(40),
  defaultTaxPercent: percent.default(18), defaultMarkupPercent: percent.default(0), defaultWastePercent: percent.default(0),
  transportIncluded: z.boolean().default(false), labourIncluded: z.boolean().default(false), description: z.string().trim().max(2000).nullable().optional(),
}).strict();
export const costingCategoryPatchSchema = costingCategorySchema.partial().strict().refine((value) => Object.keys(value).length > 0, "At least one field is required.");

export const costingItemSchema = z.object({
  name: z.string().trim().min(1).max(200),
  code: z.string().trim().min(1).max(60).regex(/^[A-Za-z0-9-]+$/).optional(),
  categoryId: z.string().uuid(),
  unit: z.string().trim().min(1).max(40),
  baseCost: money,
  sellingRate: money,
  preferredVendor: z.string().trim().max(160).nullable().optional(),
  spec: z.string().trim().max(2000).nullable().optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  rateStatus: z.enum(["draft", "active", "expired"]).default("draft"),
  imageUrl: z.string().max(200000).nullable().optional(),
}).strict();
export const costingItemPatchSchema = costingItemSchema.partial().strict().refine((value) => Object.keys(value).length > 0, "At least one field is required.");

export const vendorQuoteSchema = z.object({
  itemId: z.string().uuid(), vendorName: z.string().trim().min(1).max(160), quote: money,
  leadTimeDays: z.number().int().min(0).max(3650), rating: z.coerce.number().min(0).max(5).nullable().optional(),
}).strict();
export const vendorSelectionSchema = z.object({ selected: z.boolean().default(true) }).strict();

export const costingScenarioSchema = z.object({
  name: z.string().trim().min(1).max(160), boqId: z.string().uuid(), description: z.string().trim().max(2000).nullable().optional(),
  type: z.enum(["full_cost", "value_engineering", "vendor_switch", "custom"]).default("full_cost"),
  adjustments: z.array(z.object({ itemId: z.string().uuid(), quantity: z.coerce.number().positive().optional(), rate: money.optional(), markupPercent: percent.optional() }).strict()).max(500).default([]),
}).strict();
export const costingScenarioPatchSchema = costingScenarioSchema.partial().strict().refine((value) => Object.keys(value).length > 0, "At least one field is required.");

export const boqImportSchema = z
  .object({
    fileName: z.string().trim().min(1).max(255),
    fileType: z.enum(["csv", "xlsx", "xls"]),
    rowCount: z.number().int().min(0).max(100_000),

    columns: z
      .array(z.string().trim().min(1).max(120))
      .max(100),

    rows: z
      .array(
        z.array(
          z.union([
            z.string(),
            z.number(),
            z.boolean(),
            z.null(),
          ])
        )
      )
      .max(10_000)
      .optional(),

    projectId: z.string().uuid().optional(),
  })
  .strict();

const uuid = z.string().uuid();

const optionalNullableUuid = uuid.nullable().optional();

const isoDate = z.string().date();

const quotationCategoryDiscountSchema = z.object({
  type: z.enum(["percentage", "fixed"]),
  value: z.coerce.number().finite().min(0).max(9999999999999999),
});

export const quotationDataSchema = z.object({
  company: z.object({
    logoUrl: z.string().max(2048).nullable().optional().default(null),
    companyName: z.string().trim().max(200).optional().default(""),
    tagline: z.string().trim().max(300).optional().default(""),
    address: z.string().trim().max(500).optional().default(""),
    phone: z.string().trim().max(60).optional().default(""),
    email: z.string().trim().max(200).optional().default(""),
    website: z.string().trim().max(300).optional().default(""),
    gstin: z.string().trim().max(60).optional().default(""),
  }).optional(),
  client: z.object({
    clientName: z.string().trim().max(200).optional().default(""),
    contactNumber: z.string().trim().max(60).optional().default(""),
    email: z.string().trim().max(200).optional().default(""),
    propertyName: z.string().trim().max(200).optional().default(""),
    configuration: z.string().trim().max(120).optional().default(""),
    siteLocation: z.string().trim().max(300).optional().default(""),
  }).optional(),
  quote: z.object({
    quotationNumber: z.string().trim().max(100).optional().default(""),
    quotationDate: z.string().trim().max(40).optional().default(""),
    validTill: z.string().trim().max(40).optional().default(""),
    priceVersion: z.string().trim().max(100).optional().default(""),
    preparedBy: z.string().trim().max(160).optional().default(""),
    revisionNumber: z.string().trim().max(30).optional().default("R0"),
    proposalTitle: z.string().trim().max(240).optional().default(""),
  }).optional(),
  introGreeting: z.string().trim().max(300).optional(),
  introBody: z.string().trim().max(3000).optional(),
  rooms: z.array(z.object({
    id: z.string().max(100),
    roomName: z.string().trim().max(200),
    woodwork: z.coerce.number().finite().min(0).max(9999999999999999),
    accessories: z.coerce.number().finite().min(0).max(9999999999999999),
    services: z.coerce.number().finite().min(0).max(9999999999999999),
    included: z.boolean().default(true),
    sourceBoqId: z.string().max(100).nullable().optional(),
    sourceBoqNumber: z.string().max(100).nullable().optional(),
    sourceRoomId: z.string().max(100).nullable().optional(),
    items: z.array(z.object({
      id: z.string().max(100).optional(),
      name: z.string().max(300),
      category: z.string().max(150),
      mappedBucket: z.enum(["woodwork", "accessories", "services"]),
      unit: z.string().max(40).nullable().optional(),
      quantity: z.coerce.number().finite().min(0).optional(),
      rate: z.coerce.number().finite().min(0).optional(),
      amount: z.coerce.number().finite().min(0),
      included: z.boolean().default(true),
    })).max(500).optional(),
  })).max(200).optional(),
  selectedBoqIds: z.array(z.string().max(100)).max(50).optional(),
  discount: z.object({
    mode: z.enum(["single", "category"]).default("single"),
    scope: z.enum(["overall", "woodwork", "accessories", "services"]).default("overall"),
    type: z.enum(["percentage", "fixed"]).default("percentage"),
    value: z.coerce.number().finite().min(0).max(9999999999999999).default(0),
    label: z.string().trim().max(200).optional(),
    categoryDiscounts: z.object({
      woodwork: quotationCategoryDiscountSchema.optional(),
      accessories: quotationCategoryDiscountSchema.optional(),
      services: quotationCategoryDiscountSchema.optional(),
      overall: quotationCategoryDiscountSchema.optional(),
    }).optional(),
  }).optional(),
  gstPercent: z.coerce.number().finite().min(0).max(100).optional(),
  gstNote: z.string().trim().max(500).optional(),
  paymentSchedule: z.array(z.object({
    id: z.string().max(100),
    stage: z.string().trim().max(200),
    duePercent: z.coerce.number().finite().min(0).max(100),
    amount: z.coerce.number().finite().min(0).max(9999999999999999).optional().default(0),
  })).max(50).optional(),
  bankDetails: z.object({
    accountName: z.string().trim().max(200).optional().default(""),
    bankName: z.string().trim().max(200).optional().default(""),
    branch: z.string().trim().max(200).optional().default(""),
    accountNumber: z.string().trim().max(80).optional().default(""),
    ifsc: z.string().trim().max(40).optional().default(""),
    upiId: z.string().trim().max(160).optional().default(""),
  }).optional(),
  scopeNotes: z.string().trim().max(5000).optional(),
  termsAndConditions: z.array(z.string().trim().max(1000)).max(100).optional(),
  signature: z.object({
    companySignatoryLabel: z.string().trim().max(120).optional().default("Authorised Signatory"),
    companySignatoryName: z.string().trim().max(160).optional().default(""),
    companySignatureUrl: z.string().max(2048).nullable().optional().default(null),
    clientAcceptedLabel: z.string().trim().max(120).optional().default("Accepted by (Client)"),
    clientSignatoryCaption: z.string().trim().max(120).optional().default("Signature, Name & Date"),
  }).optional(),
  footerNote: z.string().trim().max(300).optional(),
  manualBaseValue: z.coerce.number().finite().min(0).nullable().optional(),
});

export const proposalCreateSchema = z
  .object({
    projectId: optionalNullableUuid,
    projectName: z.string().trim().min(1).max(200),
    clientName: z.string().trim().min(1).max(200),

    sourceType: z
      .enum(["scratch", "boq", "duplicate", "template"])
      .default("scratch"),

    sourceId: optionalNullableUuid,

    sourceLabel: z
      .string()
      .trim()
      .min(1)
      .max(240)
      .nullable()
      .optional(),

    proposedValue: z.coerce
      .number()
      .finite()
      .min(0)
      .max(9999999999999999),

    expiryDate: isoDate.nullable().optional(),

    internalNotes: z
      .string()
      .trim()
      .max(5000)
      .nullable()
      .optional(),

    scopeItems: z
      .array(z.string().trim().min(1).max(500))
      .max(100)
      .optional(),

    proposalTitle: z.string().trim().max(240).nullable().optional(),
    quotationNumber: z.string().trim().max(100).nullable().optional(),
    quotationDate: isoDate.nullable().optional(),
    validTill: isoDate.nullable().optional(),
    priceVersion: z.string().trim().max(100).nullable().optional(),
    preparedBy: z.string().trim().max(160).nullable().optional(),
    revisionNumber: z.string().trim().max(30).nullable().optional(),
    parentProposalId: optionalNullableUuid,
    clientContact: z.string().trim().max(60).nullable().optional(),
    clientEmail: z.string().trim().max(200).nullable().optional(),
    propertyName: z.string().trim().max(200).nullable().optional(),
    configuration: z.string().trim().max(120).nullable().optional(),
    siteLocation: z.string().trim().max(300).nullable().optional(),
    discountAmount: z.coerce.number().finite().min(0).max(9999999999999999).nullable().optional(),
    taxPercent: z.coerce.number().finite().min(0).max(100).nullable().optional(),
    boqIds: z.array(uuid).max(50).optional(),
    quotationData: quotationDataSchema.nullable().optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.sourceType !== "scratch" && !value.sourceId) {
      ctx.addIssue({
        code: "custom",
        path: ["sourceId"],
        message: "sourceId is required for this source type.",
      });
    }
  });

export const proposalPatchSchema = z
  .object({
    projectId: optionalNullableUuid,
    projectName: z.string().trim().min(1).max(200).optional(),
    clientName: z.string().trim().min(1).max(200).optional(),

    proposedValue: z.coerce
      .number()
      .finite()
      .min(0)
      .max(9999999999999999)
      .optional(),

    expiryDate: isoDate.nullable().optional(),

    internalNotes: z
      .string()
      .trim()
      .max(5000)
      .nullable()
      .optional(),

    scopeItems: z
      .array(z.string().trim().min(1).max(500))
      .max(100)
      .optional(),

    proposalTitle: z.string().trim().max(240).nullable().optional(),
    quotationNumber: z.string().trim().max(100).nullable().optional(),
    quotationDate: isoDate.nullable().optional(),
    validTill: isoDate.nullable().optional(),
    priceVersion: z.string().trim().max(100).nullable().optional(),
    preparedBy: z.string().trim().max(160).nullable().optional(),
    revisionNumber: z.string().trim().max(30).nullable().optional(),
    clientContact: z.string().trim().max(60).nullable().optional(),
    clientEmail: z.string().trim().max(200).nullable().optional(),
    propertyName: z.string().trim().max(200).nullable().optional(),
    configuration: z.string().trim().max(120).nullable().optional(),
    siteLocation: z.string().trim().max(300).nullable().optional(),
    discountAmount: z.coerce.number().finite().min(0).max(9999999999999999).nullable().optional(),
    taxPercent: z.coerce.number().finite().min(0).max(100).nullable().optional(),
    boqIds: z.array(uuid).max(50).optional(),
    quotationData: quotationDataSchema.nullable().optional(),
  })
  .strict();

export const proposalStatusSchema = z
  .object({
    status: z.enum([
      "draft",
      "sent",
      "viewed",
      "approved",
      "accepted",
      "revisions",
      "won",
      "rejected",
      "lost",
      "expired",
    ]),
  })
  .strict();

export const proposalPreviewPdfSchema = z
  .object({
    quotationData: quotationDataSchema,
  })
  .strict();

export const proposalDefaultsPatchSchema = z
  .object({
    tagline: z.string().trim().max(300).optional(),
    upiId: z.string().trim().max(160).optional(),
    quotePrefix: z.string().trim().max(30).optional(),
    defaultGstPercent: z.coerce.number().finite().min(0).max(100).optional(),
    defaultPriceVersion: z.string().trim().max(100).optional(),
    defaultValidityDays: z.coerce.number().int().min(1).max(365).optional(),
    defaultScopeNotes: z.string().trim().max(5000).optional(),
    defaultTermsAndConditions: z.array(z.string().trim().max(1000)).max(100).optional(),
    defaultPaymentSchedule: z.array(z.object({
      stage: z.string().trim().min(1).max(200),
      duePercent: z.coerce.number().finite().min(0).max(100),
    })).max(30).optional(),
    defaultSignatoryName: z.string().trim().max(160).optional(),
    defaultFooterNote: z.string().trim().max(300).optional(),
    bankDetails: z.object({
      accountName: z.string().trim().max(200).optional(),
      bankName: z.string().trim().max(200).optional(),
      branch: z.string().trim().max(200).optional(),
      accountNumber: z.string().trim().max(80).optional(),
      ifsc: z.string().trim().max(40).optional(),
      upiId: z.string().trim().max(160).optional(),
    }).optional(),
  })
  .strict();

export const folderCreateSchema = z
  .object({
    name: z.string().trim().min(1).max(160),
    parentId: optionalNullableUuid,
  })
  .strict();

export const folderPatchSchema = z
  .object({
    name: z.string().trim().min(1).max(160).optional(),
    parentId: optionalNullableUuid,
  })
  .strict()
  .refine(
    (value) => Object.keys(value).length > 0,
    "At least one field is required."
  );

export const folderDeleteSchema = z
  .object({
    confirmation: z.string().trim().min(1).max(160),
    projectId: optionalNullableUuid,
  })
  .strict();

export const documentDeleteSchema = z
  .object({
    projectId: optionalNullableUuid,
  })
  .strict();

export const documentPatchSchema = z
  .object({
    name: z.string().trim().min(1).max(255).optional(),
    folderId: uuid.optional(),
    projectId: optionalNullableUuid,
    projectName: z
      .string()
      .trim()
      .min(1)
      .max(200)
      .nullable()
      .optional(),
  })
  .strict()
  .refine(
    (value) => Object.keys(value).length > 0,
    "At least one field is required."
  );

const invoiceItemSchema = z
  .object({
    description: z.string().trim().min(1).max(500),
    quantity: z.coerce
      .number()
      .finite()
      .positive()
      .max(999999999),

    rate: z.coerce
      .number()
      .finite()
      .min(0)
      .max(999999999999),

    hsnSacCode: z.string().trim().max(50).nullable().optional(),
    unit: z.string().trim().max(50).nullable().optional(),
    taxRate: z.coerce.number().finite().min(0).max(100).optional(),
    taxableAmount: z.coerce.number().finite().min(0).optional(),
  })
  .strict();

/**
 * Base invoice schema.
 *
 * Keep this as a normal Zod object because invoicePatchSchema
 * needs to call .partial() on it.
 *
 * IMPORTANT:
 * Do not add .refine() or .superRefine() here.
 * .partial() must be called before refinements are added.
 */
const invoiceBaseSchema = z
  .object({
    type: z.enum(["invoice", "pro_forma", "quote"]),

    clientId: optionalNullableUuid,

    clientName: z
      .string()
      .trim()
      .min(1)
      .max(200),

    billingAddress: z
      .object({
        line1: z.string().trim().max(240).optional(),
        line2: z.string().trim().max(240).nullable().optional(),
        city: z.string().trim().max(120).optional(),
        state: z.string().trim().max(120).optional(),
        pincode: z.string().trim().max(20).optional(),
        country: z.string().trim().max(100).optional(),
      })
      .strict()
      .optional(),

    projectId: optionalNullableUuid,

    projectName: z
      .string()
      .trim()
      .min(1)
      .max(200),

    // Friend's latest backend change
    invoiceNumber: z
      .string()
      .trim()
      .min(1)
      .max(80)
      .optional(),

    issueDate: isoDate,

    dueDate: isoDate,

    milestone: z
      .string()
      .trim()
      .min(1)
      .max(200),

    reference: z
      .string()
      .trim()
      .max(200)
      .nullable()
      .optional(),

    taxRate: z.coerce
      .number()
      .finite()
      .min(0)
      .max(100)
      .default(18),

    additionalNotes: z
      .string()
      .trim()
      .max(5000)
      .nullable()
      .optional(),

    bankDetails: z
      .object({
        bankName: z.string().trim().min(1).max(160),
        accountHolder: z.string().trim().min(1).max(160),
        accountNumber: z.string().trim().min(1).max(40),
        ifscCode: z.string().trim().min(1).max(20),
        branch: z.string().trim().max(160).nullable().optional(),
        branchAddress: z.string().trim().max(300).nullable().optional(),
      })
      .strict()
      .nullable()
      .optional(),

    ewayBillNumber: z
      .string()
      .trim()
      .max(100)
      .nullable()
      .optional(),

    placeOfSupply: z
      .string()
      .trim()
      .max(100)
      .nullable()
      .optional(),

    placeOfSupplyCode: z
      .string()
      .trim()
      .max(10)
      .nullable()
      .optional(),

    shipToName: z
      .string()
      .trim()
      .max(200)
      .nullable()
      .optional(),

    shipToAddress: z
      .object({
        line1: z.string().trim().max(240).optional(),
        line2: z.string().trim().max(240).nullable().optional(),
        city: z.string().trim().max(120).optional(),
        state: z.string().trim().max(120).optional(),
        pincode: z.string().trim().max(20).optional(),
        country: z.string().trim().max(100).optional(),
        gstin: z.string().trim().max(30).nullable().optional(),
      })
      .strict()
      .nullable()
      .optional(),

    buyerGstin: z
      .string()
      .trim()
      .max(30)
      .nullable()
      .optional(),

    termsAndConditions: z
      .string()
      .trim()
      .max(5000)
      .nullable()
      .optional(),

    organizationSnapshot: z
      .record(z.string(), z.unknown())
      .nullable()
      .optional(),

    status: z
      .enum(["draft", "pending"])
      .default("draft"),

    items: z
      .array(invoiceItemSchema)
      .min(1)
      .max(200),
  })
  .strict();

/**
 * Invoice creation validation.
 */
export const invoiceCreateSchema = invoiceBaseSchema.superRefine(
  (value, ctx) => {
    if (value.dueDate < value.issueDate) {
      ctx.addIssue({
        code: "custom",
        path: ["dueDate"],
        message: "Due date cannot be before issue date.",
      });
    }
  }
);

/**
 * Invoice patch validation.
 *
 * IMPORTANT:
 * invoiceBaseSchema is still a normal Zod object here,
 * so .partial() works correctly.
 */
export const invoicePatchSchema = invoiceBaseSchema
  .partial()
  .strict()
  .superRefine((value, ctx) => {
    if (Object.keys(value).length === 0) {
      ctx.addIssue({
        code: "custom",
        path: [],
        message: "At least one field is required.",
      });
    }

    if (
      value.issueDate &&
      value.dueDate &&
      value.dueDate < value.issueDate
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["dueDate"],
        message: "Due date cannot be before issue date.",
      });
    }
  });

export const invoiceStatusSchema = z
  .object({
    status: z.enum([
      "draft",
      "pending",
      "sent",
      "accepted",
      "void",
    ]),
  })
  .strict();

export const paymentCreateSchema = z
  .object({
    amount: z.coerce
      .number()
      .finite()
      .positive()
      .max(9999999999999999),

    paidAt: z
      .string()
      .datetime({ offset: true })
      .optional(),

    method: z.enum([
      "cash",
      "bank_transfer",
      "card",
      "upi",
      "cheque",
      "other",
    ]),

    reference: z
      .string()
      .trim()
      .max(200)
      .nullable()
      .optional(),

    notes: z
      .string()
      .trim()
      .max(1000)
      .nullable()
      .optional(),

    receiptUrl: z
      .string()
      .trim()
      .max(2048)
      .nullable()
      .optional(),

    milestone: z
      .string()
      .trim()
      .max(200)
      .nullable()
      .optional(),

    purpose: z
      .string()
      .trim()
      .max(200)
      .nullable()
      .optional(),

    boqReference: z
      .string()
      .trim()
      .max(120)
      .nullable()
      .optional(),

    receiptName: z.string().trim().max(240).nullable().optional(),
    receiptPath: z.string().trim().max(500).nullable().optional(),
    receiptMime: z.string().trim().max(120).nullable().optional(),
    receiptSize: z.coerce.number().int().min(0).max(50_000_000).nullable().optional(),
  });

export const paymentPatchSchema = z
  .object({
    amount: z.coerce.number().finite().positive().max(9999999999999999).optional(),
    paidAt: z.string().trim().min(4).max(40).optional(),
    method: z.enum(["cash", "bank_transfer", "card", "upi", "cheque", "other"]).optional(),
    reference: z.string().trim().max(200).nullable().optional(),
    notes: z.string().trim().max(1000).nullable().optional(),
    purpose: z.string().trim().max(200).nullable().optional(),
    boqReference: z.string().trim().max(120).nullable().optional(),
    clearReceipt: z.boolean().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, "At least one payment field is required.");

export const expenseCreateSchema = z
  .object({
    type: z.enum(["project", "office"]),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expense date must be YYYY-MM-DD."),
    baseAmount: z.coerce.number().finite().positive().max(9999999999999999),
    taxApplicable: z.boolean().default(false),
    taxRate: z.coerce.number().finite().min(0).max(100).nullable().optional(),
    category: z.string().trim().min(1).max(80),
    projectId: z.string().uuid().nullable().optional(),
    paymentMethod: z.string().trim().min(1).max(60),
    reference: z.string().trim().max(120).nullable().optional(),
    receiptPath: z.string().trim().max(500).nullable().optional(),
    receiptName: z.string().trim().max(240).nullable().optional(),
    receiptMime: z.string().trim().max(120).nullable().optional(),
    receiptSize: z.coerce.number().int().min(0).max(20_000_000).nullable().optional(),
  })
  .strict();

export const expensePatchSchema = expenseCreateSchema
  .partial()
  .extend({ clearReceipt: z.boolean().optional() })
  .strict()
  .refine((data) => Object.keys(data).length > 0, "At least one expense field is required.");

export const adminCmsSchema = z
  .object({
    slug: z.string().trim().min(1).max(160),
    title: z.string().trim().min(1).max(240),
    section: z.string().trim().min(1).max(80).default("marketing"),
    content: z.record(z.string(), z.unknown()).default({}),
    status: z.enum(["draft", "published", "archived"]).default("draft"),
  })
  .strict();

export const adminBlogSchema = z
  .object({
    slug: z.string().trim().min(1).max(160),
    title: z.string().trim().min(1).max(240),
    summary: z.string().trim().max(500).nullable().optional(),
    content: z.string().max(100_000).default(""),
    category: z.string().trim().max(80).nullable().optional(),
    status: z.enum(["draft", "published", "archived"]).default("draft"),
  })
  .strict();

export const adminOfferSchema = z
  .object({
    code: z.string().trim().min(1).max(60),
    title: z.string().trim().min(1).max(200),
    discountType: z.enum(["percentage", "fixed"]).default("percentage"),
    discountValue: z.coerce.number().finite().min(0).max(999999999),
    validFrom: z.string().datetime({ offset: true }).nullable().optional(),
    validUntil: z.string().datetime({ offset: true }).nullable().optional(),
    status: z.enum(["draft", "active", "paused", "expired"]).default("active"),
  })
  .strict();
export const locationCreateSchema = z
  .object({
    name: z.string().trim().min(1, "Location name is required").max(160),
    city: z.string().trim().min(1, "City is required").max(100),
    state: z.string().trim().min(1, "State is required").max(100),
    address: z.string().trim().min(1, "Address is required").max(500),
    isDefault: z.boolean().optional(),
  })
  .strict();

export const locationPatchSchema = z
  .object({
    name: z.string().trim().min(1, "Location name cannot be empty").max(160).optional(),
    city: z.string().trim().min(1, "City cannot be empty").max(100).optional(),
    state: z.string().trim().min(1, "State cannot be empty").max(100).optional(),
    address: z.string().trim().min(1, "Address cannot be empty").max(500).optional(),
    isDefault: z.boolean().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, "At least one field is required to update.");

export const workspaceUserCreateSchema = z
  .object({
    firstName: z.string().trim().min(1, "First name is required").max(60),
    lastName: z.string().trim().min(1, "Last name is required").max(60),
    email: z.string().trim().email("Valid email address is required").transform((v) => v.toLowerCase()),
    phone: z.string().trim().min(5, "Phone number is required").max(30),
    role: z.string().trim().min(1, "Role is required").max(100),
  })
  .strict();

export const workspaceUserPatchSchema = z
  .object({
    firstName: z.string().trim().min(1, "First name cannot be empty").max(60).optional(),
    lastName: z.string().trim().min(1, "Last name cannot be empty").max(60).optional(),
    email: z.string().trim().email("Valid email address is required").transform((v) => v.toLowerCase()).optional(),
    phone: z.string().trim().min(5, "Phone number is required").max(30).optional(),
    role: z.string().trim().min(1, "Role cannot be empty").max(100).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, "At least one field is required to update.");

export const workspaceRoleCreateSchema = z
  .object({
    name: z.string().trim().min(1, "Role name is required").max(80),
    description: z.string().trim().max(300).optional(),
  })
  .strict();

export const workspaceRolePatchSchema = z
  .object({
    name: z.string().trim().min(1, "Role name cannot be empty").max(80).optional(),
    description: z.string().trim().max(300).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, "At least one field is required to update.");

export const workspacePermissionToggleSchema = z
  .object({
    permissionId: z.string().min(1).optional(),
    category: z.string().min(1).optional(),
    enabled: z.boolean(),
  })
  .strict()
  .refine((data) => Boolean(data.permissionId || data.category), "Either permissionId or category is required.");

export const additionalExportSchema = z
  .object({
    categories: z
      .array(z.enum(["projects", "boqs", "documents", "billing"]))
      .min(1, "Select at least one category to export."),
  })
  .strict();

export const additionalRetentionSchema = z
  .object({
    recycleBinDays: z.number().int().min(1).max(365).optional(),
    autoDeleteDrafts: z.boolean().optional(),
    draftRetentionDays: z.number().int().min(1).max(365).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, "At least one retention setting must be provided.");

export const deleteAccountSchema = z
  .object({
    confirmation: z.string().trim().optional(),
    forceTransfer: z.boolean().optional(),
  })
  .strict();

export const projectClientInviteSchema = z
  .object({
    email: z
      .string()
      .trim()
      .email()
      .max(254)
      .transform((val) => val.toLowerCase())
      .optional(),
    clientName: z.string().trim().min(1).max(160).optional(),
    message: z.string().trim().max(2000).optional(),
  })
  .strict();

export const clientRegisterSchema = z
  .object({
    fullName: z.string().trim().min(1, "Full Name is required").max(160),
    email: z
      .string()
      .trim()
      .email("Enter a valid email address")
      .max(254)
      .transform((val) => val.toLowerCase()),
    password: z.string().min(10, "Password must be at least 10 characters long"),
    confirmPassword: z.string().min(10, "Confirm password is required"),
  })
  .strict()
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const clientDocumentSignSchema = z
  .object({
    signerName: z.string().trim().min(1, "Signer name is required").max(160),
    consent: z.boolean().refine((val) => val === true, "You must agree to electronically sign this document"),
    signatureType: z.enum(["draw", "type"]).optional(),
    signatureData: z.string().max(500000).optional(),
    signatureText: z.string().trim().optional(),
  })
  .strict();

export const clientOnboardingStepSchema = z
  .object({
    step: z.enum(["welcome", "documents", "dashboard"]),
  })
  .strict();

const moodBoardCropSchema = z
  .object({
    x: z.coerce.number().min(0).max(100).default(50),
    y: z.coerce.number().min(0).max(100).default(50),
    zoom: z.coerce.number().min(0.5).max(3).optional(),
  })
  .passthrough();

const moodBoardImageSchema = z
  .object({
    id: z.string().max(120),
    name: z.string().max(300).default(""),
    title: z.string().max(300).optional(),
    caption: z.string().max(1000).optional(),
    label: z.string().max(120).optional(),
    previewUrl: z.string().max(2_500_000).default(""),
    storagePath: z.string().max(500).optional(),
    fileType: z.string().max(100).optional(),
    size: z.coerce.number().min(0).optional(),
    isCover: z.boolean().optional(),
    uploadedAt: z.string().max(100).optional(),
    notes: z.string().max(2000).optional(),
    originalFileName: z.string().max(300).optional(),
    position: z.coerce.number().int().min(0).optional(),
    cropSettings: moodBoardCropSchema.optional(),
    sectionRole: z.string().max(80).optional(),
    width: z.coerce.number().optional(),
    height: z.coerce.number().optional(),
  })
  .passthrough();

const moodBoardCategorySchema = z
  .object({
    id: z.string().max(120),
    name: z.string().max(200),
    description: z.string().max(4000).optional(),
    designNotes: z.string().max(4000).optional(),
    expanded: z.boolean().optional(),
    imageCount: z.coerce.number().int().min(0).optional(),
    images: z.array(moodBoardImageSchema).max(200).optional(),
    position: z.coerce.number().int().min(0).optional(),
    layoutType: z.enum(["layout-a", "layout-b", "grid-4x4", "split"]).optional(),
    includeInPdf: z.boolean().optional(),
    categoryType: z.enum(["room", "materials", "general"]).optional(),
    itemGroups: z.array(z.record(z.string(), z.unknown())).optional(),
  })
  .passthrough();

export const moodBoardPresentationSchema = z
  .object({
    general: z.record(z.string(), z.unknown()).optional(),
    aboutStudio: z.record(z.string(), z.unknown()).optional(),
    materials: z.record(z.string(), z.unknown()).optional(),
    services: z.record(z.string(), z.unknown()).optional(),
    designProcess: z.record(z.string(), z.unknown()).optional(),
    contact: z.record(z.string(), z.unknown()).optional(),
    pdfSettings: z.record(z.string(), z.unknown()).optional(),
  })
  .passthrough();

export const moodBoardCreateSchema = z
  .object({
    name: z.string().trim().min(1, "Moodboard title is required").max(160),
    projectId: z.string().max(120).nullable().optional(),
    projectName: z.string().trim().max(200).nullable().optional(),
    clientId: z.string().max(120).nullable().optional(),
    clientName: z.string().trim().max(200).nullable().optional(),
    clientSubtitle: z.string().trim().max(200).nullable().optional(),
    boqReference: z.string().trim().max(120).nullable().optional(),
    leadId: z.string().max(120).nullable().optional(),
    leadName: z.string().trim().max(200).nullable().optional(),
    mode: z.enum(["blank", "template"]).default("blank"),
    selectedTemplate: z.string().max(80).optional(),
    categories: z.array(moodBoardCategorySchema).max(100).default([]),
    images: z.array(moodBoardImageSchema).max(500).default([]),
    description: z.string().max(5000).nullable().optional(),
    status: z.enum(["DRAFT", "IN_PROGRESS", "COMPLETED", "ARCHIVED"]).default("DRAFT"),
    coverImage: z.string().max(2_500_000).nullable().optional(),
    subtitle: z.string().max(500).nullable().optional(),
    projectLocation: z.string().max(300).nullable().optional(),
    projectType: z.string().max(160).nullable().optional(),
    creationDate: z.string().max(60).nullable().optional(),
    referenceNumber: z.string().max(120).nullable().optional(),
    preparedBy: z.string().max(160).nullable().optional(),
    versionNumber: z.string().max(60).nullable().optional(),
    additionalNotes: z.string().max(5000).nullable().optional(),
    theme: z.enum(["editorial", "light", "dark"]).optional(),
    presentation: moodBoardPresentationSchema.optional(),
  })
  .strict();

// The create defaults are replaced here: a status change would otherwise empty the categories and images
export const moodBoardPatchSchema = moodBoardCreateSchema.extend({
  mode: z.enum(["blank", "template"]).optional(),
  categories: z.array(moodBoardCategorySchema).max(100).optional(),
  images: z.array(moodBoardImageSchema).max(500).optional(),
  status: z.enum(["DRAFT", "IN_PROGRESS", "COMPLETED", "ARCHIVED"]).optional(),
}).partial().strict();

export const moodBoardPreviewPdfSchema = z
  .object({
    moodBoard: moodBoardCreateSchema.extend({
      id: z.string().max(120).optional(),
      createdBy: z.string().max(160).optional(),
      createdAt: z.string().optional(),
      updatedAt: z.string().optional(),
    }).passthrough(),
  })
  .passthrough();

export function fieldErrors(error: z.ZodError) {
  const result: Record<string, string[]> = {};

  for (const issue of error.issues) {
    const key = issue.path.join(".") || "body";
    (result[key] ??= []).push(issue.message);
  }

  return result;
}



