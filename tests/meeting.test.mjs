import { test } from "node:test";
import assert from "node:assert/strict";
import { analyze, createLimiter } from "../lib/meeting.mjs";
import { checkedResult, LIMIT } from "../lib/contract.mjs";

const r = (text) =>
  new Request("https://example.org/api/summary", {
    method: "POST",
    body: JSON.stringify({ text }),
    headers: { "content-type": "application/json" },
  });
const sample =
  "Договорились выпустить первую версию в пятницу. Аня подготовит макет, Борис проверит форму.";
const config = { getKey: async () => "sk-or-" + "x".repeat(36) };
const demo = { getKey: async () => "" };
const run = (text, send, settings = config) => analyze(r(text), settings, send, () => true);
const success = (data) =>
  Response.json({
    choices: [{ finish_reason: "stop", message: { content: JSON.stringify(data) } }],
  });
const task = {
  quote: "Аня подготовит макет",
  action: "Подготовить макет",
  owner: "Аня",
  deadline: null,
};
const result = { summary: "Релиз в пятницу.", tasks: [task] };
for (const [text, code] of [
  ["", 400],
  [" \n\t  ", 400],
  [{}, 400],
  ["я".repeat(LIMIT + 1), 413],
]) {
  test("Отклоняет неверный ввод " + typeof text + " / " + String(text).length, async () => {
    let calls = 0;
    const response = await run(text, () => {
      calls++;
    });
    assert.equal(response.status, code);
    assert.equal(calls, 0);
  });
}
test("Ровно 20 000 символов допустимы", async () => {
  assert.equal(
    (await run("я".repeat(LIMIT), async () => success({ summary: "Текст", tasks: [] }))).status,
    200,
  );
});
test("OpenRouter разрешает только бесплатную модель. Клиент не получает ключ", async () => {
  let body;
  const response = await run(sample, async (url, params) => {
    body = JSON.parse(params.body);
    return success(result);
  });
  assert.equal(response.status, 200);
  assert.match(body.model, /^deepseek\/.+:free$/);
  assert.deepEqual(body.provider.max_price, { prompt: 0, completion: 0, request: 0 });
  assert.equal(body.provider.allow_fallbacks, false);
  assert.equal(body.messages.at(-1).content, sample);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.deepEqual(await response.json(), { ...result, mode: "deepseek" });
});
test("Срок релиза и выдуманное имя не попадают в задачу", () => {
  const data = { ...result, tasks: [{ ...task, owner: "Петя", deadline: "в пятницу" }] };
  const [clean] = checkedResult(data, sample).tasks;
  assert.equal(clean.owner, null);
  assert.equal(clean.deadline, null);
});
test("Сохраняет подтверждённый срок с переносом строки в тексте", () => {
  const data = {
    ...result,
    tasks: [{ ...task, quote: "Аня подготовит макет до среды", deadline: "до среды" }],
  };
  assert.deepEqual(checkedResult(data, "Аня подготовит макет\nдо среды."), data);
});
test("Цитата отсутствует — возвращает ошибку, а не неподтверждённое поручение", async () => {
  const response = await run("Обсудили погоду", async () => success(result));
  assert.equal(response.status, 502);
});
test("Нет задач при пустом массиве", async () => {
  const data = await (
    await run("Всем привет", async () => success({ summary: "Приветствие", tasks: [] }))
  ).json();
  assert.deepEqual(data.tasks, []);
});
test("Некорректный JSON модели отклоняется", async () => {
  const response = await run(sample, async () =>
    Response.json({ choices: [{ finish_reason: "stop", message: { content: "not JSON" } }] }),
  );
  assert.equal(response.status, 502);
});
test("Ошибка авторизации не раскрывает ответ провайдера", async () => {
  const response = await run(sample, async () => new Response("private", { status: 401 }));
  assert.equal(response.status, 503);
  assert.doesNotMatch(await response.text(), /private/);
});
test("Лимит не приводит к платному повтору", async () => {
  let count = 0;
  const response = await run(sample, async () => {
    count++;
    return new Response(null, { status: 429 });
  });
  assert.equal(response.status, 429);
  assert.equal(count, 1);
});
test("Разрыв соединения допускает повтор с тем же текстом", async () => {
  assert.equal(
    (
      await run(sample, async () => {
        throw Error();
      })
    ).status,
    502,
  );
  assert.equal((await run(sample, async () => success(result))).status, 200);
});
test("Локальный лимит", () => {
  const claim = createLimiter(1);
  assert.ok(claim());
  assert.equal(claim(), false);
});
test("Серверный лимит до вызова поставщика", async () => {
  let count = 0;
  const res = await run(
    sample,
    () => {
      count++;
    },
    { ...config, takeQuota: async () => false },
  );
  assert.equal(res.status, 429);
  assert.equal(count, 0);
});
test("Демо обозначено и не вызывает сеть", async () => {
  const d = await (
    await run(
      sample,
      () => {
        throw Error();
      },
      demo,
    )
  ).json();
  assert.equal(d.mode, "demo");
  assert.match(d.summary, /пятницу/);
  assert.deepEqual(
    d.tasks.map((t) => [t.owner, t.deadline]),
    [
      ["Аня", null],
      ["Борис", null],
    ],
  );
});
test("Демо не назначает автора реплики ответственным за безличное поручение", async () => {
  const d = await (await run("Лена: Нужно обновить меню.", undefined, demo)).json();
  assert.equal(d.tasks[0].owner, null);
});

const account = "a".repeat(32);
const token = "b".repeat(40);
const cfConfig = { getKey: async () => "cf:" + account + ":" + token };
test("Cloudflare получает только собственный токен, фиксированную модель и текст", async () => {
  let sent;
  const response = await run(sample, async (url, init) => {
    sent = { url, init };
    return Response.json({status: "completed", output: [
      {type: "reasoning", summary: []},
      {type: "message", content: [{type: "output_text", text: JSON.stringify(result)}]},
    ]});
  }, cfConfig);
  assert.equal(sent.url, "https://api.cloudflare.com/client/v4/accounts/" + account + "/ai/v1/responses");
  assert.equal(sent.init.headers.Authorization, "Bearer " + token);
  assert.equal(sent.init.redirect, "manual");
  const payload = JSON.parse(sent.init.body);
  assert.equal(payload.model, "@cf/openai/gpt-oss-120b");
  assert.equal(payload.input, sample);
  assert.ok(payload.instructions.includes("JSON"));
  assert.equal(payload.provider, undefined);
  assert.deepEqual(await response.json(), { ...result, mode: "cloudflare" });
});
test("При смене провайдера открытая вкладка не отправляет текст другой модели", async () => {
  let calls = 0;
  const req = new Request("https://example.org/api/summary", {
    method: "POST", headers: { "content-type": "application/json" },
    body: JSON.stringify({ text: sample, provider: "deepseek" }),
  });
  const response = await analyze(req, cfConfig, () => { calls++; }, () => true);
  assert.equal(response.status, 409);
  assert.equal(calls, 0);
});
test("Некорректный ID и неизвестный токен не отправляются в сеть", async () => {
  for (const key of ["cf:../:" + token, token, "cf:" + account + ":sk-or-" + token]) {
    let calls = 0;
    const response = await run(sample, () => { calls++; }, { getKey: async () => key });
    assert.equal(response.status, 502);
    assert.equal(calls, 0);
  }
});
test("При исчерпании квоты Cloudflare нет переключения на другой сервис", async () => {
  let calls = 0;
  const response = await run(sample, () => {
    calls++;
    return Response.json({ error: token }, { status: 429 });
  }, cfConfig);
  assert.equal(response.status, 429);
  assert.equal(calls, 1);
  assert.ok(!(await response.text()).includes(token));
});

test("Уникальная реплика от первого лица сохраняет подпись и срок", () => {
  const quote = "Я подготовлю рецептуры до среды.";
  const input = "Саша: Меню запускаем в понедельник.\nЛена: " + quote;
  const data = { ...result, tasks: [{ action: "Подготовить рецептуры", owner: null, deadline: "до среды", quote }] };
  const [clean] = checkedResult(data, input).tasks;
  assert.equal(clean.quote, "Лена: " + quote);
  assert.equal(clean.owner, "Лена");
  assert.equal(clean.deadline, "до среды");
});
test("При двух одинаковых репликах нельзя угадать автора", () => {
  const quote = "Я проверю форму.";
  const input = "Аня: " + quote + "\nСаша: " + quote;
  const [clean] = checkedResult({ ...result, tasks: [{ ...task, quote }] }, input).tasks;
  assert.equal(clean.owner, null);
});
test("Безличное поручение не назначается говорящему", () => {
  const quote = "Саша: Нужно обновить меню.";
  const [clean] = checkedResult({ ...result, tasks: [{...task, quote, owner:"Саша"}] }, quote).tasks;
  assert.equal(clean.owner, null);
});
test("Перенаправление поставщика не передаёт ключ на другой адрес", async () => {
  let calls = 0;
  const res = await run(sample, (url, init) => {
    calls++;
    assert.equal(init.redirect, "manual");
    return Response.redirect("https://example.org", 302);
  }, cfConfig);
  assert.equal(res.status, 502);
  assert.equal(calls, 1);
});
