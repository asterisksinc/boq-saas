export const PASSWORD_MIN = 10;

export type PasswordCheck = { id: string; label: string; met: boolean; required: boolean };
export type PasswordStrength = { score: 0 | 1 | 2 | 3 | 4; label: string; checks: PasswordCheck[]; valid: boolean };

const COMMON = /^(password|qwerty|welcome|letmein|admin|iloveyou|abc123|12345)/i;
const LABELS = ["", "Weak", "Fair", "Good", "Strong"] as const;

/** Only length is required, matching the server rule. The rest is advice that raises the strength. */
export function passwordStrength(password: string, email = ""): PasswordStrength {
  const long = password.length >= PASSWORD_MIN;
  const mixed = /[a-z]/.test(password) && /[A-Z]/.test(password);
  const extra = /\d/.test(password) || /[^A-Za-z0-9]/.test(password);
  const name = email.split("@")[0]?.toLowerCase() ?? "";
  const guessable = COMMON.test(password) || /^(.)\1+$/.test(password) || (name.length > 3 && password.toLowerCase().includes(name));

  const checks: PasswordCheck[] = [
    { id: "length", label: `At least ${PASSWORD_MIN} characters`, met: long, required: true },
    { id: "mixed", label: "Upper and lower case letters", met: mixed, required: false },
    { id: "extra", label: "A number or symbol", met: extra, required: false },
  ];

  let score = 0;
  if (password) {
    score = 1;
    if (long && !guessable) score = 2 + (mixed && extra ? 1 : 0) + (password.length >= 14 ? 1 : 0);
  }
  return { score: score as PasswordStrength["score"], label: LABELS[score], checks, valid: long };
}
