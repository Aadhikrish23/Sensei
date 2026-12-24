// The rules the server checks (Backend/src/validations/auth.validation.ts).
export const PASSWORD_RULE =
  "At least 8 characters, with an uppercase letter, a lowercase letter, a number and a symbol.";

export const passwordProblem = (password: string) => {
  if (!password) return "Enter a password";
  if (password.length < 8) return "Use at least 8 characters";
  if (password.length > 72) return "Use at most 72 characters";
  if (!/[A-Z]/.test(password)) return "Add an uppercase letter";
  if (!/[a-z]/.test(password)) return "Add a lowercase letter";
  if (!/[0-9]/.test(password)) return "Add a number";
  if (!/[^A-Za-z0-9]/.test(password)) return "Add a symbol, such as ! or #";
  return "";
};
