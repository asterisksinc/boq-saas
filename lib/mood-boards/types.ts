export type MoodBoardStatus =
  | "DRAFT"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "ARCHIVED";

export type MoodBoardTemplateLayout =
  | "grid-4x4"
  | "collage"
  | "modern"
  | "minimal"
  | "magazine"
  | "split";

export type MoodBoardRoomLayout =
  | "layout-a"
  | "layout-b"
  | "grid-4x4"
  | "split";

export type MoodBoardThemeMode = "editorial" | "light" | "dark";

export type MoodBoardTypographyPreset =
  | "architectural"
  | "modern-sans"
  | "editorial-serif";

export interface ImageCropSettings {
  x: number; // 0..100 object-position X %
  y: number; // 0..100 object-position Y %
  zoom?: number; // 1..2.5 scale
}

export interface MoodBoardImage {
  id: string;
  name: string;
  title?: string;
  caption?: string;
  label?: string;
  previewUrl: string;
  storagePath?: string;
  fileType?: string;
  size?: number;
  isCover?: boolean;
  uploadedAt?: string;
  notes?: string;
  originalFileName?: string;
  position?: number;
  cropSettings?: ImageCropSettings;
  sectionRole?: string;
  width?: number;
  height?: number;
}

export interface MoodBoardItem {
  id: string;
  description: string;
  quantity: number;
  rate: number;
  amount: number;
}

export interface MoodBoardItemGroup {
  id: string;
  name: string;
  itemCount?: number;
  items: MoodBoardItem[];
}

export interface MoodBoardCategory {
  id: string;
  name: string;
  description?: string;
  designNotes?: string;
  expanded?: boolean;
  imageCount?: number;
  images?: MoodBoardImage[];
  position?: number;
  layoutType?: MoodBoardRoomLayout;
  includeInPdf?: boolean;
  categoryType?: "room" | "materials" | "general";
  /** The project room this section was filled from, when it came from a project. */
  sourceRoomId?: string;
  itemGroups?: MoodBoardItemGroup[];
}

export interface MoodBoardDesignFocusItem {
  id: string;
  label: string;
  displayOrder: number;
}

export interface MoodBoardAboutStudio {
  heading: string;
  paragraph1: string;
  paragraph2: string;
  approachHeading: string;
  approachDescription: string;
  focusHeading: string;
  focusItems: MoodBoardDesignFocusItem[];
  featuredImage?: MoodBoardImage | null;
}

export type MoodBoardMaterialCategory =
  | "Stone"
  | "Wood"
  | "Concrete"
  | "Metal"
  | "Fabric"
  | "Glass"
  | "Tiles"
  | "Paint"
  | "Custom";

export interface MoodBoardMaterial {
  id: string;
  name: string;
  category: string;
  description?: string;
  finish?: string;
  texture?: string;
  color?: string;
  supplier?: string;
  referenceNumber?: string;
  label?: string;
  image: MoodBoardImage;
  displayOrder: number;
}

export interface MoodBoardMaterialsSection {
  title: string;
  showDetails?: boolean;
  items: MoodBoardMaterial[];
}

export interface MoodBoardServiceItem {
  id: string;
  number: string;
  name: string;
  description?: string;
  displayOrder: number;
}

export interface MoodBoardServicesSection {
  heading: string;
  subtitle: string;
  description: string;
  featuredImage?: MoodBoardImage | null;
  items: MoodBoardServiceItem[];
}

export interface MoodBoardProcessStep {
  id: string;
  number: string;
  title: string;
  description: string;
  image?: MoodBoardImage | null;
  displayOrder: number;
}

export interface MoodBoardProcessSection {
  heading: string;
  steps: MoodBoardProcessStep[];
  galleryImages: MoodBoardImage[];
}

export interface MoodBoardContactSection {
  heading: string;
  description: string;
  phone: string;
  website: string;
  email: string;
  address: string;
  companyName: string;
  tagline: string;
  images: MoodBoardImage[];
  overrideCompanyProfile?: boolean;
}

export interface MoodBoardPdfSettings {
  theme: MoodBoardThemeMode;
  accentColor: string;
  typographyPreset: MoodBoardTypographyPreset;
  includeCover: boolean;
  includeAboutStudio: boolean;
  includeMaterials: boolean;
  includeServices: boolean;
  includeDesignProcess: boolean;
  includeContact: boolean;
  showPageNumbers: boolean;
  showHeader: boolean;
  showFooter: boolean;
  footerText?: string;
  pageSize: "A4";
}

export interface MoodBoardGeneralInfo {
  companyName: string;
  companyLogo?: string | null;
  subtitle: string;
  coverSubtitle?: string;
  projectLocation?: string;
  projectType?: string;
  creationDate?: string;
  referenceNumber?: string;
  preparedBy?: string;
  versionNumber?: string;
  additionalNotes?: string;
  coverImagePosition?: ImageCropSettings;
}

export interface MoodBoardPresentationData {
  general: MoodBoardGeneralInfo;
  aboutStudio: MoodBoardAboutStudio;
  materials: MoodBoardMaterialsSection;
  services: MoodBoardServicesSection;
  designProcess: MoodBoardProcessSection;
  contact: MoodBoardContactSection;
  pdfSettings: MoodBoardPdfSettings;
}

export interface MoodBoardDefaults {
  /** Identifies whose browser draft this is, so drafts never cross accounts. */
  draftScope?: string;
  companyName: string;
  companyLogo: string | null;
  phone: string;
  website: string;
  email: string;
  address: string;
  tagline: string;
  preparedBy: string;
  projects: Array<{
    id: string;
    name: string;
    projectCode?: string | null;
    clientName?: string | null;
    location?: string | null;
    projectType?: string | null;
    boqReference?: string | null;
  }>;
  clients?: Array<{
    id: string;
    name: string;
    subtitle?: string;
  }>;
  leads: Array<{
    id: string;
    name: string;
  }>;
  creators?: string[];
}

export interface MoodBoardLeadOption {
  id: string;
  name: string;
  role?: string;
  avatar?: string;
}

export interface MoodBoard {
  id: string;
  name: string;
  description?: string;
  projectId: string;
  projectName: string;
  clientId: string;
  clientName: string;
  clientSubtitle?: string;
  boqReference?: string;
  leadId?: string;
  leadName?: string;
  mode?: "blank" | "template";
  selectedTemplate?: string;
  categories?: MoodBoardCategory[];
  images: MoodBoardImage[];
  status: MoodBoardStatus;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  coverImage?: string;
  // Architectural presentation extension (persisted in DB & storage snapshot)
  subtitle?: string;
  projectLocation?: string;
  projectType?: string;
  creationDate?: string;
  referenceNumber?: string;
  preparedBy?: string;
  versionNumber?: string;
  additionalNotes?: string;
  theme?: MoodBoardThemeMode;
  presentation?: MoodBoardPresentationData;
}

export interface CreateMoodBoardInput {
  name: string;
  projectId: string;
  projectName?: string;
  clientId?: string;
  clientName?: string;
  clientSubtitle?: string;
  boqReference?: string;
  leadId?: string;
  leadName?: string;
  mode?: "blank" | "template";
  selectedTemplate?: string;
  categories?: MoodBoardCategory[];
  description?: string;
  status?: MoodBoardStatus;
  coverImage?: string;
  images?: MoodBoardImage[];
  createdBy?: string;
  subtitle?: string;
  projectLocation?: string;
  projectType?: string;
  creationDate?: string;
  referenceNumber?: string;
  preparedBy?: string;
  versionNumber?: string;
  additionalNotes?: string;
  theme?: MoodBoardThemeMode;
  presentation?: MoodBoardPresentationData;
}

export interface UpdateMoodBoardInput {
  name?: string;
  projectId?: string;
  projectName?: string;
  clientId?: string;
  clientName?: string;
  clientSubtitle?: string;
  boqReference?: string;
  leadId?: string;
  leadName?: string;
  mode?: "blank" | "template";
  selectedTemplate?: string;
  categories?: MoodBoardCategory[];
  description?: string;
  status?: MoodBoardStatus;
  coverImage?: string;
  images?: MoodBoardImage[];
  subtitle?: string;
  projectLocation?: string;
  projectType?: string;
  creationDate?: string;
  referenceNumber?: string;
  preparedBy?: string;
  versionNumber?: string;
  additionalNotes?: string;
  theme?: MoodBoardThemeMode;
  presentation?: MoodBoardPresentationData;
}

export interface MoodBoardFilterState {
  status: string; // "ALL" or MoodBoardStatus
  projectId: string; // "ALL" or projectId
  clientId: string; // "ALL" or clientId
  createdBy: string; // "ALL" or creator name
  search: string;
}

export interface MoodBoardProjectOption {
  id: string;
  name: string;
  defaultClientId: string;
  defaultClientName: string;
  defaultClientSubtitle?: string;
  boqReference?: string;
  location?: string;
  projectType?: string;
}

export interface MoodBoardClientOption {
  id: string;
  name: string;
  subtitle?: string;
}

export interface MoodBoardTemplate {
  id: string;
  name: string;
  category: string;
  description: string;
  coverImage: string;
  images: MoodBoardImage[];
  tags: string[];
}

export interface MoodBoardRepository {
  getAll(): Promise<MoodBoard[]>;
  getById(id: string): Promise<MoodBoard | null>;
  create(input: CreateMoodBoardInput): Promise<MoodBoard>;
  update(id: string, input: UpdateMoodBoardInput): Promise<MoodBoard>;
  delete(id: string): Promise<void>;
  duplicate(id: string): Promise<MoodBoard>;
  archive(id: string): Promise<MoodBoard>;
  getTemplates?(): Promise<MoodBoardTemplate[]>;
  getDefaults?(): Promise<MoodBoardDefaults>;
  saveDraft?(data: any): void;
  loadDraft?(): any | null;
  clearDraft?(): void;
}
