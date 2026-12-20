// Это серверный модуль. Адрес API и модель задаются здесь, клиент не может их менять.
import { MODEL } from "./contract.mjs";

export function cloudflareKey(account, token) {
  if (typeof account !== "string" || !/^[a-f0-9]{32}$/i.test(account) ||
      typeof token !== "string" || !/^[A-Za-z0-9_-]{30,256}$/.test(token) || token.startsWith("sk-"))
    throw new Error("Invalid Cloudflare credentials");
  return "cf:" + account + ":" + token;
}

export function provider(key) {
  if (!key) return "demo";
  return key.startsWith("cf:") ? "cloudflare" : "deepseek";
}

export function connection(key) {
  const mode = provider(key);
  if (mode === "cloudflare") {
    const [, account, token] = key.split(":");
    if (cloudflareKey(account, token) !== key) throw new Error("Invalid Cloudflare credentials");
    return {
      mode,
      token,
      url: "https://api.cloudflare.com/client/v4/accounts/" + account + "/ai/v1/responses",
      params: {
        model: "@cf/openai/gpt-oss-120b",
        reasoning: { effort: "low" },
        max_output_tokens: 3000,
        stream: false,
      },
    };
  }
  if (!/^sk-or-[a-zA-Z0-9_-]{20,250}$/.test(key)) throw new Error("Invalid key");
  return {
    mode,
    token: key,
    url: "https://openrouter.ai/api/v1/chat/completions",
    params: {
      model: MODEL,
      max_tokens: 5000,
      provider: { max_price: { prompt: 0, completion: 0, request: 0 }, allow_fallbacks: false },
    },
  };
}
