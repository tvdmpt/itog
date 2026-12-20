// Ознакомительный режим для русского текста без API. Не выдаём эвристику за ответ ИИ.
const forms = {
  подготовит: "подготовить",
  подготовлю: "подготовить",
  проверит: "проверить",
  проверю: "проверить",
  сделает: "сделать",
  сделаю: "сделать",
  обновит: "обновить",
  обновлю: "обновить",
  пришлёт: "прислать",
  пришлет: "прислать",
  пришлю: "прислать",
  отправит: "отправить",
  отправлю: "отправить",
  соберёт: "собрать",
  соберет: "собрать",
  соберу: "собрать",
  напишет: "написать",
  напишу: "написать",
  согласует: "согласовать",
  согласую: "согласовать",
  исправит: "исправить",
  исправлю: "исправить",
  утвердит: "утвердить",
  проведёт: "провести",
  проведу: "провести",
  сверит: "сверить",
  сверю: "сверить",
  позвонит: "позвонить",
  позвоню: "позвонить",
  разошлёт: "разослать",
  разошлю: "разослать",
};
const date =
  /(?:^|\s)((?:до|к|в|во|на)\s+(?:понедельник|вторник|сред|четверг|пятниц|суббот|воскресень)[а-яё]*|(?:до|к)\s+\d{1,2}(?::\d\d|[.]\d\d|\s+[а-я]+)|сегодня|завтра|послезавтра)(?=[\s,]|$)/iu;
export function preview(text) {
  const lines = text
    .split(/(?:[.!?;]\s+|\n+)/u)
    .map((s) => s.trim())
    .filter(Boolean);
  const tasks = [],
    notes = [];
  for (const line of lines) {
    const speaker = line.match(/^([А-ЯЁ][а-яё-]+):\s*/u);
    const sentence = line.slice(speaker?.[0].length || 0).replace(/[.!?]+$/, "");
    let found = false;
    for (const part of sentence.split(/,\s+|\s+и\s+(?=[А-ЯЁ])/u)) {
      if (
        tasks.length >= 30 ||
        /(?:не нужно|отмен|предлагаю|может быть|не будем)/iu.test(part) ||
        line.endsWith("?")
      )
        continue;
      const deadline = part.match(date)?.[1] || null;
      const body = (deadline ? part.replace(deadline, "") : part).trim().replace(/\s+/g, " ");
      const m = body.match(/^(?:([А-ЯЁ][а-яё-]+|Я|я)\s+)?(?:[—–-]\s+)?([а-яё]+)\s+(.+)$/u);
      if (!m) continue;
      const [, who, verb, object] = m;
      const action =
        forms[verb.toLowerCase()] ||
        (/^(нужно|надо|необходимо|задача)$/iu.test(who) && /ть$/u.test(verb) ? verb : null);
      if (!action) continue;
      const owner =
        !who || /^я$/iu.test(who)
          ? speaker?.[1] || null
          : /^(нужно|надо|необходимо|задача)$/iu.test(who)
            ? null
            : who;
      tasks.push({
        action: action[0].toUpperCase() + action.slice(1) + " " + object,
        owner,
        deadline,
        quote: line,
      });
      found = true;
    }
    if (!found && sentence) notes.push(sentence);
  }
  const main = notes.filter((s) =>
    /решили|согласова|договорили|обсудили|утвердили|переносим/iu.test(s),
  );
  const summary = (main.length ? main : notes.length ? notes : lines)
    .slice(0, 2)
    .join(". ")
    .replace(/[.!]+$/, "");
  return {
    summary:
      summary.length > 420
        ? summary.slice(0, 417) + "…"
        : (summary || "Нет содержательного текста") + ".",
    tasks,
  };
}
