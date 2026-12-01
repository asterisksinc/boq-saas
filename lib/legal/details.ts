/**
 * Company details used across the legal pages. The copy carries placeholders like "[Insert Legal Entity Name]";
 * fill a value here and every policy picks it up. A value left as null keeps the placeholder text visible.
 */
export const LEGAL_DETAILS: Record<string, string | null> = {
  "[Insert Date]": "01 December 2026",
  "[Insert Legal Entity Name]": null,
  "[Insert Registered Address]": null,
  "[Insert Company Address]": null,
  "[Insert City, State, Postal Code]": null,
  "[Insert City, India]": null,
  "[Insert Country]": "India",
  "[Insert Website URL]": null,
  "[insert website URL]": null,
  "[insert subprocessors URL]": null,
  "[Insert Support Email]": null,
  "[Insert Privacy Email]": null,
  "[Insert Security Email]": null,
  "[Insert Phone Number]": null,
  "[Insert Number]": null,
  "[DPO Name]": null,
  "[DPO Email]": null,
};

/** Replaces every filled placeholder; unfilled ones stay as written. */
export function fillLegalDetails(text: string): string {
  return text.replace(/\[(?:Insert|insert|DPO)[^\]]*\]/g, (token) => LEGAL_DETAILS[token] ?? token);
}
