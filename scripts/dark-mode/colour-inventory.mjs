// Lists every hard-coded colour in app/, components/ and lib/. Read-only on source; writes docs/dark-mode/colour-inventory.csv.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const files = [];
(function walk(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const path = join(dir, entry.name);
        if (entry.isDirectory()) walk(path);
        else if (/\.(css|tsx?|svg)$/.test(entry.name)) files.push(path);
    }
})("app"), ["components", "lib"].forEach(function walk(dir) {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
        const path = join(dir, entry.name);
        if (entry.isDirectory()) walk(path);
        else if (/\.(css|tsx?|svg)$/.test(entry.name)) files.push(path);
    }
});

const literal = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})\b|\b(?:rgba?|hsla?|oklch|oklab)\([^()]*(?:\([^()]*\))?[^()]*\)/g;
const named = /(?<![-\w.#])(white|black|gr[ae]y|silver|red|green|blue|orange|yellow|purple|whitesmoke|gainsboro|navy)(?![-\w(])/g;
const colourProp = /(?:^|[;{\s"',])((?:background(?:-color|-image)?|color|border(?:-(?:top|right|bottom|left))?(?:-color)?|outline(?:-color)?|box-shadow|text-shadow|fill|stroke|stop-color|caret-color|accent-color|backgroundColor|borderColor|boxShadow|borderTop|borderBottom|borderLeft|borderRight|--[\w-]+))\s*[:=]\s*/g;

// Outputs that must stay in the light brand template.
const lightOnly = /pdf|email|export|print|invoice-pdf|quotation-pdf/i;
const modules = ["boq", "costing", "template", "workflow", "lead", "project", "activit", "task", "document", "proposal", "quotation", "invoice", "payment", "expense", "analytics", "report", "integration", "vendor", "mood", "billing", "help", "ticket", "setting", "preference", "profile", "organization", "security", "auth", "login", "register", "onboarding", "client", "admin", "dashboard", "overview", "notification", "search", "sidebar", "rail", "header", "modal", "drawer", "toast", "table", "pagination", "btn", "empty", "skeleton"];
const alias = { activit: "activities", task: "activities", mood: "moodboards", quotation: "proposals", report: "analytics", ticket: "help", preference: "settings", profile: "settings", organization: "settings", security: "settings", login: "auth", register: "auth", overview: "dashboard", rail: "shell", sidebar: "shell", header: "shell", search: "shell", notification: "shell", modal: "shared", drawer: "shared", toast: "shared", table: "shared", pagination: "shared", btn: "shared", empty: "shared", skeleton: "shared" };
const marketingFile = /app\/(page\.tsx|home\.css|about|features|solutions|product|pricing|connect|contact|book-a-demo|blog|guides|resources|help-center|faqs|boq-templates|costing-templates|product-updates|vendor-marketplace|client-portal|security|module-page\.css|lead-page\.css|resources\.css)|components\/(home|MarketingChrome|LegalPage)|lib\/marketing|lib\/legal|-policy|terms-of|data-processing/;

function moduleOf(file, selector) {
    if (marketingFile.test(file)) return "marketing";
    const pick = (text) => modules.find((m) => text.toLowerCase().includes(m));
    const fromFile = /globals\.css$/.test(file) ? null : pick(file.replace(/^(app|components|lib)\//, ""));
    const found = fromFile ?? pick(selector) ?? null;
    return found ? (alias[found] ?? found) : "unassigned";
}

function luminance(value) {
    let r, g, b;
    if (value === "white") return 1;
    if (value === "black") return 0;
    if (value.startsWith("#")) {
        let h = value.slice(1);
        if (h.length < 6) h = [...h].map((c) => c + c).join("");
        [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
    } else if (value.startsWith("rgb")) [r, g, b] = value.match(/[\d.]+/g).map(Number);
    else return null;
    const lin = (c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function role(prop) {
    if (!prop) return "other";
    if (/shadow/i.test(prop)) return "shadow";
    if (/^--/.test(prop)) return "token definition";
    if (/border|outline/i.test(prop)) return "border";
    if (/background/i.test(prop)) return "surface";
    if (/fill|stroke|stop/i.test(prop)) return "svg";
    return "text";
}

function token(kind, value) {
    const l = luminance(value);
    if (kind === "shadow") return "--shadow-*";
    if (kind === "token definition") return "(map existing token)";
    if (l === null) return "(review)";
    const hex = value.startsWith("#") ? value.toLowerCase() : "";
    if (/^#(2563eb|1a4dd8|1d4ed8|3b82f6|1946b5)/.test(hex)) return kind === "text" ? "--link" : "--brand";
    if (/^#(ef4444|dc2626|d94343|b91c1c)/.test(hex)) return "--danger-*";
    if (/^#(22c55e|10b981|16a34a|5bb98e|059669)/.test(hex)) return "--success-*";
    if (/^#(f59e0b|d97706|fbbf24)/.test(hex)) return "--warning-*";
    if (kind === "surface") return l > 0.9 ? "--surface-1" : l > 0.7 ? "--surface-2" : l < 0.08 ? "--surface-inverse" : "(review)";
    if (kind === "border") return l > 0.7 ? "--border-subtle" : l > 0.3 ? "--border-default" : "--border-strong";
    return l > 0.8 ? "--text-inverse" : l < 0.08 ? "--text-primary" : l < 0.25 ? "--text-secondary" : "--text-tertiary";
}

const rows = [];
for (const file of files) {
    const raw = readFileSync(file, "utf8");
    const blank = (m) => m.replace(/[^\n]/g, " ");
    const text = raw.replace(/\/\*[\s\S]*?\*\//g, blank).replace(/(^|\s)\/\/[^\n]*/g, blank);
    const isCss = file.endsWith(".css");
    let selector = "";
    text.split("\n").forEach((line, index) => {
        if (isCss && line.includes("{")) selector = line.slice(0, line.indexOf("{")).trim() || selector;
        const props = [...line.matchAll(colourProp)].map((m) => [m.index, m[1]]);
        const hits = [...line.matchAll(literal)].map((m) => [m.index, m[0]]);
        // Named colours only where a colour property precedes them, so prose and class names do not count.
        for (const m of line.matchAll(named)) if (props.some(([i]) => i < m.index) || /\b(fill|stroke|color)=["']/.test(line)) hits.push([m.index, m[1]]);
        for (const [at, value] of hits) {
            if (/^#\d{1,3}$/.test(value) && !isCss) continue; // "#12" in copy is not a colour
            const prop = props.filter(([i]) => i <= at).pop()?.[1];
            const kind = role(prop);
            const exempt = lightOnly.test(file) && !isCss;
            rows.push({ file, line: index + 1, value, role: kind, token: exempt ? "exempt: light output" : token(kind, value), module: exempt ? "light output" : moduleOf(file, isCss ? selector : line) });
        }
    });
}

const cell = (v) => (/[",]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : v);
writeFileSync("docs/dark-mode/colour-inventory.csv", ["file,line,value,role,proposed_token,module", ...rows.map((r) => [r.file, r.line, r.value, r.role, r.token, r.module].map(cell).join(","))].join("\n") + "\n");
const count = (key) => Object.entries(rows.reduce((a, r) => ((a[r[key]] = (a[r[key]] ?? 0) + 1), a), {})).sort((a, b) => b[1] - a[1]);
console.log("total", rows.length, "files", new Set(rows.map((r) => r.file)).size, "distinct values", new Set(rows.map((r) => r.value.toLowerCase().replace(/\s/g, ""))).size);
for (const key of ["module", "role", "file"]) console.log(key, JSON.stringify(count(key).slice(0, key === "file" ? 18 : 60)));
console.log("values", JSON.stringify(count("value").slice(0, 25)));
console.log("review", rows.filter((r) => r.token === "(review)").length);
