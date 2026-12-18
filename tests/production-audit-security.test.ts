import { afterEach, describe, expect, it } from "vitest";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { isClientPortalUser, isPlatformAdminUser } from "../lib/auth/roles";
import { encryptIntegrationSecret, decryptIntegrationSecret, oauthUrl } from "../lib/integrations/server";
import { computeExpenseAmounts } from "../lib/server/expenses";

const root = process.cwd();
const read = (...parts: string[]) => readFileSync(join(root, ...parts), "utf8");

function walkFiles(dir: string): string[] {
  const full = join(root, dir);
  if (!existsSync(full)) return [];
  const results: string[] = [];
  for (const entry of readdirSync(full, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === ".next") continue;
    const rel = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(rel));
    } else if (/\.(ts|tsx|js|jsx|mjs)$/.test(entry.name)) {
      results.push(rel);
    }
  }
  return results;
}

describe("Production Security, Role Separation & Zero-Mock Audit Verification", () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it("enforces app_metadata-only role verification and blocks client-writable user_metadata escalation", () => {
    const forgedAdmin = {
      email: "attacker@example.com",
      user_metadata: { role: "admin" },
      app_metadata: { role: "member" },
    } as { email: string; app_metadata: Record<string, unknown> };
    expect(isPlatformAdminUser(forgedAdmin)).toBe(false);
    expect(isClientPortalUser(forgedAdmin)).toBe(false);

    expect(isPlatformAdminUser({ email: "ops@studio.in", app_metadata: { role: "admin" } })).toBe(true);
    expect(isPlatformAdminUser({ email: "ops@studio.in", app_metadata: { role: "platform_admin" } })).toBe(true);
    expect(isClientPortalUser({ email: "client@acme.in", app_metadata: { role: "client" } })).toBe(true);

    process.env.PLATFORM_ADMIN_EMAILS = "founder@studio.in, lead@studio.in";
    expect(isPlatformAdminUser({ email: "FOUNDER@studio.in", app_metadata: {} })).toBe(true);
    expect(isPlatformAdminUser({ email: "user@studio.in", app_metadata: {} })).toBe(false);
  });

  it("requires INTEGRATION_TOKEN_ENCRYPTION_KEY in non-test runtimes and round-trips AES-256-GCM secrets", () => {
    process.env.INTEGRATION_TOKEN_ENCRYPTION_KEY = "unit-test-strong-secret-key";
    const encrypted = encryptIntegrationSecret(JSON.stringify({ googleClientSecret: "gsec-123" }));
    expect(encrypted).not.toContain("gsec-123");
    expect(JSON.parse(decryptIntegrationSecret(encrypted)).googleClientSecret).toBe("gsec-123");

    const oauth = oauthUrl("email", "state-1", "https://app.example.com/cb", { googleClientId: "cid-1" });
    expect(oauth).toContain("client_id=cid-1");

    const serverSource = read("lib", "integrations", "server.ts");
    expect(serverSource).toContain("INTEGRATION_TOKEN_ENCRYPTION_KEY (or AUTH_OTP_SECRET) environment variable is required");
    expect(serverSource).not.toContain("default-integration-secret");
  });

  it("computes authoritative expense GST totals without trusting client-submitted totals", () => {
    expect(computeExpenseAmounts(1000, true, 18)).toEqual({ baseAmount: 1000, taxAmount: 180, totalAmount: 1180 });
    expect(computeExpenseAmounts(1000, false, 18)).toEqual({ baseAmount: 1000, taxAmount: 0, totalAmount: 1000 });
    expect(computeExpenseAmounts(333.335, true, 12)).toEqual({ baseAmount: 333.34, taxAmount: 40, totalAmount: 373.34 });
  });

  it("ensures no production file in app/, components/, or lib/ imports removed mock modules", () => {
    const prodFiles = [...walkFiles("app"), ...walkFiles("components"), ...walkFiles("lib")];
    const forbiddenImports = [
      "paymentMockData",
      "mood-boards/mock-data",
      "leads/local-store",
      "__resetMockPayments",
      "__resetExpenses",
      "PROTOTYPE_OTP",
    ];
    expect(existsSync(join(root, "lib", "payments", "paymentMockData.ts"))).toBe(false);
    expect(existsSync(join(root, "lib", "mood-boards", "mock-data.ts"))).toBe(false);
    expect(existsSync(join(root, "lib", "leads", "local-store.ts"))).toBe(false);

    for (const file of prodFiles) {
      const content = readFileSync(join(root, file), "utf8");
      for (const token of forbiddenImports) {
        expect(content, `${file} must not reference ${token}`).not.toContain(token);
      }
    }
  });

  it("keeps admin endpoints protected and marketing/env files free of committed secrets", () => {
    const adminServer = read("lib", "server", "admin.ts");
    expect(adminServer).toContain("isPlatformAdminUser");
    expect(adminServer).toContain('"FORBIDDEN"');

    const vendorBackend = read("lib", "vendors", "backend.ts");
    expect(vendorBackend).toContain("randomInt(100000, 1000000)");
    expect(vendorBackend).not.toContain("123456");
    expect(vendorBackend).not.toContain("devCode");

    const envExample = read(".env.example");
    expect(envExample).not.toMatch(/INTEGRATION_TOKEN_ENCRYPTION_KEY=[A-Za-z0-9]{16,}/);

    const migration = read("supabase", "migrations", "20261215120000_production_audit_fixes.sql").toLowerCase();
    expect(migration).toContain("alter table public.expenses enable row level security");
    expect(migration).toContain("alter table public.marketplace_vendors enable row level security");
    expect(migration).toContain("alter table public.marketplace_vendor_contacts enable row level security");
    expect(migration).toContain("record_workspace_invoice_payment");
    expect(migration).toContain("record_client_invoice_payment");
  });
});
