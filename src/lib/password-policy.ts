const COMMON_PASSWORDS = new Set([
  "password",
  "password123",
  "12345678",
  "123456789",
  "1234567890",
  "qwerty123",
  "letmein123",
  "welcome123",
  "wareroom123",
  "admin123",
  "iloveyou",
  "sunshine1",
]);

export interface PasswordCheckResult {
  valid: boolean;
  score: number; // 0..4
  label: "Weak" | "Fair" | "Strong" | "Very strong";
  issues: string[];
}

/**
 * Strong client-side password policy supporting zero-cost Supabase Free Tier
 * (where HaveIBeenPwned leaked password protection requires Supabase Pro).
 */
export function evaluatePasswordStrength(password: string): PasswordCheckResult {
  const issues: string[] = [];
  if (password.length < 10) issues.push("At least 10 characters");
  if (!/[a-z]/.test(password)) issues.push("One lowercase letter");
  if (!/[A-Z]/.test(password)) issues.push("One uppercase letter");
  if (!/\d/.test(password)) issues.push("One number");
  if (!/[^A-Za-z0-9]/.test(password)) issues.push("One special symbol");
  if (COMMON_PASSWORDS.has(password.toLowerCase())) issues.push("Avoid common/leaked passwords");

  const checksPassed = 5 - issues.filter((i) => i !== "Avoid common/leaked passwords").length;
  const isCommon = COMMON_PASSWORDS.has(password.toLowerCase());
  const score = isCommon ? 0 : Math.min(4, Math.max(0, checksPassed - (password.length < 10 ? 1 : 0)));
  const label = score >= 4 ? "Very strong" : score === 3 ? "Strong" : score === 2 ? "Fair" : "Weak";

  return {
    valid: issues.length === 0,
    score,
    label,
    issues,
  };
}
