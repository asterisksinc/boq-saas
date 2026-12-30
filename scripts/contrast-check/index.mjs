// Checks every foreground/background pair in app/theme-tokens.css against WCAG AA, in both themes.
// Exits 1 on a failure that is not listed in KNOWN_LIGHT. --markdown prints the matrix as a table.
import { readFileSync } from "node:fs";

const css = readFileSync(new URL("../../app/theme-tokens.css", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const themes = { light: {}, dark: {} };
for (const [, selector, body] of css.matchAll(/(:root[^{]*)\{([^}]*)\}/g)) {
    const target = selector.includes("dark") ? themes.dark : themes.light;
    for (const [, name, value] of body.matchAll(/(--[\w-]+)\s*:\s*([^;]+);/g)) target[name] = value.trim();
}
const dark = { ...themes.light, ...themes.dark };

function colour(vars, name) {
    let value = vars[name];
    if (value === undefined) throw new Error(`Unknown token ${name}`);
    const ref = value.match(/^var\((--[\w-]+)\)$/);
    if (ref) return colour(vars, ref[1]);
    if (value.startsWith("#")) return [1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16)).concat(1);
    const parts = value.match(/[\d.]+/g).map(Number);
    return [parts[0], parts[1], parts[2], parts[3] ?? 1];
}

const over = ([r, g, b, a], under) => [r, g, b].map((c, i) => c * a + under[i] * (1 - a)).concat(1);
const luminance = (rgb) => {
    const [r, g, b] = rgb.slice(0, 3).map((c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const ratio = (a, b) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
};

const surfaces = ["--bg-canvas", "--surface-1", "--surface-2", "--surface-3"];
const pairs = [];
const add = (fg, bg, need) => pairs.push({ fg, bg, need });
for (const bg of surfaces) {
    for (const fg of ["--text-primary", "--text-secondary", "--text-tertiary", "--link", "--accent-fg"]) add(fg, bg, 4.5);
    for (const fg of ["--success-fg", "--warning-fg", "--danger-fg", "--info-fg"]) add(fg, bg, 4.5);
    add("--focus-ring", bg, 3);
}
for (const status of ["success", "warning", "danger", "info"]) {
    add(`--${status}-fg`, `--${status}-bg`, 4.5);
    add(`--${status}-solid`, "--surface-1", 3);
}
for (const bg of ["--surface-1", "--surface-2"]) {
    for (const fg of ["--text-strong", "--text-strongest", "--text-body", "--text-neutral", "--text-muted"]) add(fg, bg, 4.5);
}
add("--info-deep", "--info-bg", 4.5);
add("--on-brand", "--danger-fill", 4.5);
add("--on-brand", "--danger-badge", 4.5);
add("--on-brand", "--brand", 4.5);
add("--on-brand", "--brand-hover", 4.5);
add("--on-brand-navy", "--brand-navy", 4.5);
add("--accent", "--surface-1", 3);
add("--brand", "--bg-canvas", 3);
add("--brand", "--surface-1", 3);
add("--input-border", "--input-bg", 3);
add("--input-border", "--surface-1", 3);
add("--text-primary", "--input-bg", 4.5);
add("--text-tertiary", "--input-bg", 4.5); // placeholder
add("--text-primary", "--row-hover", 4.5);
add("--text-primary", "--row-selected", 4.5);
add("--code-fg", "--code-bg", 4.5);
add("--chart-axis", "--surface-1", 4.5);
for (let i = 1; i <= 8; i++) add(`--chart-cat-${i}`, "--surface-1", 3);

// Light stays as it looks today, so these existing shortfalls are reported, not failed.
// Chart colours 2-5 must therefore always carry a direct label or a table view.
const KNOWN_LIGHT = new Set([
    "--text-tertiary|--surface-3",
    "--text-muted|--surface-1", "--text-muted|--surface-2", "--on-brand|--danger-badge",
    "--input-border|--input-bg", "--input-border|--surface-1",
    "--chart-cat-2|--surface-1", "--chart-cat-3|--surface-1", "--chart-cat-4|--surface-1", "--chart-cat-5|--surface-1",
]);

const rows = [];
let failures = 0;
for (const [theme, vars] of [["light", themes.light], ["dark", dark]]) {
    const base = colour(vars, "--surface-1");
    for (const { fg, bg, need } of pairs) {
        const under = over(colour(vars, bg), base);
        const got = ratio(over(colour(vars, fg), under), under);
        const known = theme === "light" && KNOWN_LIGHT.has(`${fg}|${bg}`);
        const result = got >= need ? "pass" : known ? "known" : "FAIL";
        if (result === "FAIL") failures++;
        rows.push({ theme, fg, bg, need, got: got.toFixed(2), result });
    }
}

if (process.argv.includes("--markdown")) {
    const find = (theme, p) => rows.find((r) => r.theme === theme && r.fg === p.fg && r.bg === p.bg);
    console.log("| Foreground | Background | Needs | Light | Dark |\n|---|---|---|---|---|");
    for (const p of pairs) {
        const cell = (r) => (r.result === "pass" ? r.got : `${r.got} **${r.result}**`);
        console.log(`| \`${p.fg}\` | \`${p.bg}\` | ${p.need} | ${cell(find("light", p))} | ${cell(find("dark", p))} |`);
    }
} else {
    for (const r of rows.filter((r) => r.result !== "pass")) console.log(`${r.result}  ${r.theme}  ${r.fg} on ${r.bg}: ${r.got} (needs ${r.need})`);
}
const known = rows.filter((r) => r.result === "known").length;
console.error(`${rows.length} checks, ${rows.length - failures - known} pass, ${known} known light shortfalls, ${failures} failures`);
process.exit(failures ? 1 : 0);
