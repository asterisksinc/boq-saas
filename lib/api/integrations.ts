import { apiDownloadBlob, apiRequest } from './client';

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  return apiRequest<T>(path, options);
}

export type IntegrationProvider = 'meta_lead_ads' | 'google_ads' | 'custom_website' | 'whatsapp' | 'email' | 'razorpay';
export type IntegrationStatus = 'not_connected' | 'connecting' | 'connected' | 'paused' | 'error';
export type FormFieldType = 'short_answer' | 'long_answer' | 'dropdown' | 'checkbox' | 'link';

export type Integration = {
  id: string;
  workspaceId: string;
  provider: IntegrationProvider;
  name: string;
  status: IntegrationStatus;
  config: Record<string, unknown>;
  connectedAt: string | null;
  lastSyncedAt: string | null;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
};

export type IntegrationSummary = {
  activeIntegrations: number;
  totalIntegrations: number;
  leadsCaptured: number;
  leadsToday: number;
  leadsTodayChangePercent: number;
  failedDeliveries: number;
};

export type IntegrationFormField = {
  id: string;
  formId: string;
  name: string;
  fieldType: FormFieldType;
  required: boolean;
  position: number;
  config: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
};

export type IntegrationForm = {
  id: string;
  workspaceId: string;
  integrationId: string;
  name: string;
  publicToken: string;
  campaignId: string | null;
  campaignName: string | null;
  status: 'active' | 'paused' | 'archived';
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  fields?: IntegrationFormField[];
};

export type IntegrationLead = {
  id: string;
  workspaceId: string;
  integrationId: string;
  formId: string | null;
  campaignId: string | null;
  sourceProvider: string;
  payload: Record<string, unknown>;
  status: 'delivered' | 'failed' | 'pending';
  errorMessage: string | null;
  createdAt: string;
};

export type IntegrationAnalytics = {
  leadsOverTime: { date: string; count: number }[];
  leadSourceBreakdown: { source: string; count: number }[];
  totalLeads: number;
};

export type CreateFormInput = {
  integrationId: string;
  name: string;
  campaignId?: string;
  campaignName?: string;
  fields: { name: string; fieldType: FormFieldType; required?: boolean; position?: number; config?: Record<string, unknown> }[];
};

export type UpdateFormInput = {
  name?: string;
  campaignId?: string | null;
  campaignName?: string | null;
  status?: 'active' | 'paused' | 'archived';
  fields?: { id?: string; name: string; fieldType: FormFieldType; required?: boolean; position?: number; config?: Record<string, unknown> }[];
};

export type FormLead = { id: string; formId: string; payload: Record<string, unknown>; status: string; createdAt: string; };
export type FormWithStats = { id: string; name: string; publicToken: string; campaignName: string | null; status: string; leadsThisMonth: number; lastLeadAt: string | null; };
export type PaymentSummaryData = { accountReceived: number; amountDue: number; totalPending: number; failedPayments: number; currency: string; accountReceivedChange: number; amountDueChange: number; totalPendingChange: number; failedPaymentsChange: number; };
export type PaymentAnalyticsData = { paymentOverview: { date: string; label?: string; received: number; due: number; pending: number; }[]; statusBreakdown: { successful: number; pending: number; failed: number; total: number; }; currency: string; period?: string; };
export type Transaction = { id: string; paymentId: string; projectName: string; projectCode: string; boqRef: string; invoiceNumber: string; amount: number; currency: string; clientName: string; method: string; timestamp: string; status: string; };

export type CreditLedgerEntry = {
  id: string;
  amount: number;
  kind: string;
  channel: string | null;
  reference_id: string | null;
  description: string | null;
  created_at: string;
};

export type CreditsOverview = {
  balance: number;
  updatedAt: string | null;
  ledger: CreditLedgerEntry[];
};

export type AutomationDelivery = {
  id: string;
  integration_id: string;
  channel: 'whatsapp' | 'email';
  recipient: string;
  subject: string | null;
  body: string;
  event_type: string;
  reference_id: string | null;
  credits: number;
  status: 'pending' | 'sent' | 'failed';
  error_message?: string | null;
  sent_at?: string | null;
  created_at: string;
};

export const integrationsApi = {
  credentials: () => request<{ values: Record<string, string>; configured: Record<string, boolean> }>('/api/v1/integration-credentials'),
  saveCredentials: (input: Record<string, string>) => request<{ values: Record<string, string>; configured: Record<string, boolean> }>('/api/v1/integration-credentials', { method: 'PATCH', body: JSON.stringify(input) }),
  list: () => request<{ items: Integration[] }>('/api/v1/integrations'),
  summary: () => request<IntegrationSummary>('/api/v1/integrations/summary'),
  get: (id: string) => request<Integration>(`/api/v1/integrations/${id}`),
  connect: (input: { provider: IntegrationProvider; config?: Record<string, unknown> }) => request<Integration>('/api/v1/integrations/connect', { method: 'POST', body: JSON.stringify(input) }),
  oauthStart: (id: string, provider: 'email' | 'meta_lead_ads' | 'google_ads') =>
    request<{ provider: string; authorizationUrl: string; expiresInSeconds: number }>(`/api/v1/integrations/${encodeURIComponent(id)}/oauth/start?provider=${encodeURIComponent(provider)}`),
  completeWhatsApp: (id: string, input: { accessToken: string; phoneNumberId: string; businessAccountId: string; displayPhoneNumber?: string }) =>
    request<Integration>(`/api/v1/integrations/${encodeURIComponent(id)}/whatsapp/complete`, { method: 'POST', body: JSON.stringify(input) }),
  sync: (id: string) =>
    request<{ imported: number; scanned: number; provider: string; syncedAt: string }>(`/api/v1/integrations/${encodeURIComponent(id)}/sync`, { method: 'POST' }),
  disconnect: (id: string) => request<{ success: boolean }>(`/api/v1/integrations/${id}/disconnect`, { method: 'POST' }),
  pause: (id: string) => request<Integration>(`/api/v1/integrations/${id}/pause`, { method: 'POST' }),
  resume: (id: string) => request<Integration>(`/api/v1/integrations/${id}/resume`, { method: 'POST' }),
  analytics: (id: string, period?: string) => request<IntegrationAnalytics>(`/api/v1/integrations/${id}/analytics${period ? `?period=${period}` : ''}`),
  
  listForms: () => request<{ items: IntegrationForm[] }>('/api/v1/integrations/forms'),
  getForm: (formId: string) => request<IntegrationForm>(`/api/v1/integrations/forms/${formId}`),
  createForm: (input: CreateFormInput) => request<IntegrationForm>('/api/v1/integrations/forms', { method: 'POST', body: JSON.stringify(input) }),
  updateForm: (formId: string, input: UpdateFormInput) => request<IntegrationForm>(`/api/v1/integrations/forms/${formId}`, { method: 'PATCH', body: JSON.stringify(input) }),
  deleteForm: (formId: string) => request<{ deleted: boolean }>(`/api/v1/integrations/forms/${formId}`, { method: 'DELETE' }),
  
  // New Form Endpoints
  listFormLeads: (formId: string, params?: { page?: number; pageSize?: number; search?: string }) => {
    const sp = new URLSearchParams();
    if (params?.page) sp.set("page", String(params.page));
    if (params?.pageSize) sp.set("pageSize", String(params.pageSize));
    if (params?.search) sp.set("search", params.search);
    const q = sp.toString();
    return request<{ items: FormLead[], page: number, pageSize: number, total: number, hasMore: boolean }>(`/api/v1/integrations/forms/${formId}/leads${q ? `?${q}` : ""}`);
  },
  pauseForm: (formId: string) => request<IntegrationForm>(`/api/v1/integrations/forms/${formId}/pause`, { method: 'POST' }),
  resumeForm: (formId: string) => request<IntegrationForm>(`/api/v1/integrations/forms/${formId}/resume`, { method: 'POST' }),
  exportFormLeads: async (formId: string) => {
    return apiDownloadBlob(`/api/v1/integrations/forms/${formId}/export`);
  },

  // Credits & Automations
  listCredits: () => request<CreditsOverview>('/api/v1/credits'),
  grantCredits: (input: { amount: number; channel?: string; referenceId?: string; description?: string }) =>
    request<CreditsOverview>('/api/v1/credits/grant', { method: 'POST', body: JSON.stringify(input) }),
  listAutomationDeliveries: (limit = 50) =>
    request<{ items: AutomationDelivery[] }>(`/api/v1/automation-deliveries?limit=${limit}`),
  sendAutomation: (input: { channel: 'whatsapp' | 'email'; recipient: string; subject?: string; body: string; eventType?: string; referenceId?: string }) =>
    request<{ delivery: AutomationDelivery; remainingCredits: number }>('/api/v1/automations/send', { method: 'POST', body: JSON.stringify(input) }),

  // Integration Detail Lists
  listIntegrationForms: (integrationId: string) => request<{ items: FormWithStats[] }>(`/api/v1/integrations/${integrationId}/forms`),
  
  // Payment Integrations
  paymentSummary: (integrationId: string) => request<PaymentSummaryData>(`/api/v1/integrations/${integrationId}/payment-summary`),
  paymentAnalytics: (integrationId: string, period?: string) => request<PaymentAnalyticsData>(`/api/v1/integrations/${integrationId}/payment-analytics${period ? `?period=${period}` : ''}`),
  transactions: (integrationId: string, params?: { page?: number; pageSize?: number; search?: string; status?: string; method?: string }) => {
    const sp = new URLSearchParams();
    if (params?.page) sp.set("page", String(params.page));
    if (params?.pageSize) sp.set("pageSize", String(params.pageSize));
    if (params?.search) sp.set("search", params.search);
    if (params?.status) sp.set("status", params.status);
    if (params?.method) sp.set("method", params.method);
    const q = sp.toString();
    return request<{ items: Transaction[], page: number, pageSize: number, total: number, hasMore: boolean }>(`/api/v1/integrations/${integrationId}/transactions${q ? `?${q}` : ""}`);
  },
};
