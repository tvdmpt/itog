export const examples = [
  {
    title: "Выпуск продукта",
    text: "Договорились выпустить первую версию в пятницу. Аня подготовит макет, Борис проверит форму.",
  },
  {
    title: "Планёрка кофейни",
    text: "Саша: Обсудили обновление сезонного меню. Решили запустить его в понедельник.\n\nЛена: Я подготовлю рецептуры до среды.\n\nАнтон: Я проверю остатки на складе завтра.\n\nСаша: Нужно обновить меню на сайте.\n\nЛена: Может быть, ещё снимем ролик?\n\nСаша: Пока отложим эту идею.",
  },
  {
    title: "Разговор без задач",
    text: "Катя: Обсудили итоги месяца. Количество обращений в поддержку снизилось на 12%.\n\nМиша: Время ответа осталось прежним.\n\nКатя: Решили оставить текущий график без изменений.",
  },
];
export type Task = { action: string; owner: string | null; deadline: string | null; quote: string };
export type Result = { summary: string; tasks: Task[]; mode: "demo" | "deepseek" | "cloudflare" };
export function format(result: Result, done: number[]) {
  const items = result.tasks.map((t, i) =>
    ["- [" + (done.includes(i) ? "x" : " ") + "] " + t.action, t.owner, t.deadline]
      .filter(Boolean)
      .join(" — "),
  );
  return [
    "Резюме встречи",
    result.summary,
    "",
    "Задачи",
    ...(items.length ? items : ["Задачи не найдены."]),
  ].join("\n");
}
