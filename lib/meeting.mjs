import { connection, provider } from "./providers.mjs";
import { preview } from "./preview.mjs";
import { LIMIT, instructions, schema, checkedResult } from "./contract.mjs";

const reply = (data, status = 200) =>
  Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
const fail = (status, error) => reply({ error }, status);
const unavailable = "Сервис анализа временно недоступен. Повторите попытку чуть позже.";
const malformed = "Не удалось сверить результат с текстом встречи. Запустите обработку ещё раз.";

// Небольшой предохранитель для демостенда. Счётчик локален для экземпляра сервера.
export function createLimiter(max = 10, interval = 60000) {
  let reset = 0,
    requests = 0;
  return () => {
    const now = Date.now();
    if (now >= reset) {
      requests = 0;
      reset = now + interval;
    }
    return ++requests <= max;
  };
}
const permit = createLimiter();

export async function analyze(request, config, send = (url, init) => globalThis.fetch(url, init), allow = permit) {
  if (request.method !== "POST") return fail(405, "Используйте POST.");
  if (request.headers.get("sec-fetch-site") === "cross-site")
    return fail(403, "Откройте приложение в новой вкладке.");
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json")
    return fail(415, "Ожидается текст встречи в формате JSON.");

  const sizeError = () => fail(413, "Сократите расшифровку до 20 000 символов.");
  const bytes = LIMIT * 6 + 256;
  if (Number(request.headers.get("content-length")) > bytes) return sizeError();
  let text, demoOnly, expected;
  try {
    const reader = request.body?.getReader();
    if (!reader) throw Error();
    const decoder = new TextDecoder();
    let raw = "",
      length = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > bytes) {
        await reader.cancel();
        return sizeError();
      }
      raw += decoder.decode(value, { stream: true });
    }
    const input = JSON.parse(raw + decoder.decode());
    expected = input?.provider;
    demoOnly = input?.demoOnly === true;
    text = typeof input?.text === "string" ? input.text.trim() : "";
  } catch {
    return fail(400, "Не удалось прочитать запрос. Повторите попытку.");
  }
  if (!text) return fail(400, "Вставьте текст встречи.");
  if (text.length > LIMIT) return sizeError();
  if (!allow()) return fail(429, "Слишком много запросов. Повторите через минуту.");
  let key;
  try {
    key = demoOnly ? "" : (await config.getKey())?.trim();
    if (expected && expected !== provider(key))
      return fail(409, "Настройки модели изменились. Скопируйте текст и обновите страницу.");
    if (config.takeQuota && !(await config.takeQuota(Boolean(key))))
      return fail(
        429,
        "Лимит запросов исчерпан. Попробуйте позже. Суточный лимит обновляется в 03:00 МСК.",
      );
  } catch {
    return fail(503, unavailable);
  }
  if (!key) return reply({ ...preview(text), mode: "demo" });

  const timeout = AbortSignal.timeout(45000);
  let response, service;
  try {
    service = connection(key);
    const prompt = instructions + "\nОтветь только JSON по схеме: " + JSON.stringify(schema);
    response = await send(service.url, {
      method: "POST",
      redirect: "manual",
      headers: { Authorization: "Bearer " + service.token, "Content-Type": "application/json" },
      body: JSON.stringify({
        ...service.params,
        ...(service.mode === "cloudflare"
          ? { instructions: prompt, input: text }
          : { messages: [{ role: "system", content: prompt }, { role: "user", content: text }] }),
      }),
      signal: typeof AbortSignal.any === "function" ? AbortSignal.any([timeout, request.signal]) : timeout,
    });
  } catch (error) {
    const kind = ["abort","signal","redirect","illegal invocation","blocked","network","header","policy","denied","invalid url"]
      .find((tag) => String(error?.message).toLowerCase().includes(tag))?.toUpperCase() ?? "FETCH";
    return fail(
      timeout.aborted || request.signal.aborted ? 504 : 502,
      timeout.aborted
        ? "Обработка заняла слишком много времени. Попробуйте сократить текст."
        : unavailable + " (" + kind + ")",
    );
  }
  if (response.status === 429)
    return fail(429, "Модель перегружена или исчерпан бесплатный лимит. Попробуйте позже.");
  if (response.status === 401)
    return fail(503, "Сервис не принял ключ. Владельцу нужно проверить подключение.");
  if ([402, 403, 404].includes(response.status))
    return fail(
      503,
      "Бесплатная модель недоступна. Проверьте настройки доступа или повторите позже.",
    );
  if (!response.ok) {
    // Только числовые коды для диагностики, без текста ответа провайдера.
    const fault = await response.json().catch(() => null);
    const code = fault?.errors?.[0]?.code ?? fault?.error?.code;
    const suffix = /^\d{1,8}$/.test(String(code)) ? "/" + code : "";
    return fail(502, unavailable + " (" + response.status + suffix + ")");
  }
  try {
    const body = await response.json();
    const data = body.result ?? body;
    const choice = data.choices?.[0];
    if (choice?.finish_reason === "length" || data.status === "incomplete")
      return fail(422, "Ответ не поместился. Разделите встречу на две части.");
    if (choice?.finish_reason && choice.finish_reason !== "stop") return fail(502, unavailable);
    const answer = service.mode === "cloudflare"
      ? data.output?.find((item) => item.type === "message")?.content
          ?.find((part) => part.type === "output_text")?.text ?? data.output_text
      : choice?.message?.content;
    if (typeof answer !== "string") return fail(502, unavailable + " (FORMAT)");
    const content = answer
      .trim()
      .replace(/^```(?:json)?\s*/i, "")
      .replace(/\s*```$/, "");
    return reply({ ...checkedResult(JSON.parse(content), text), mode: service.mode });
  } catch {
    return fail(502, malformed);
  }
}
