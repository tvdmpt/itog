import { cloudflareKey } from "./providers.mjs";
import { createLimiter } from "./meeting.mjs";

export async function getKey() {
  const account = process.env.CLOUDFLARE_ACCOUNT_ID?.trim();
  const token = process.env.CLOUDFLARE_AI_TOKEN?.trim();
  if (account || token) return cloudflareKey(account, token);
  return process.env.OPENROUTER_API_KEY?.trim() || "";
}

const minute = createLimiter(6);
const day = createLimiter(40, 86400000);
export async function takeQuota(ai: boolean) {
  return !ai || (minute() && day());
}
