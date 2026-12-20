import { useState } from "react";
import {
  Check,
  CheckCheck,
  UserRound,
  CalendarDays,
  Quote,
  ListChecks,
  FileText,
  Copy,
  ClipboardCheck,
  Download,
} from "lucide-react";
import { format, type Result } from "./examples";

export default function Report({ result }: { result: Result }) {
  const [done, setDone] = useState<number[]>([]);
  const [copied, setCopied] = useState(false);
  const [hint, setHint] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(format(result, done));
      setHint("");
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      setHint("Копирование недоступно. Скачайте результат файлом.");
    }
  }
  function download() {
    const url = URL.createObjectURL(
      new Blob(["\uFEFF", format(result, done)], { type: "text/plain;charset=utf-8" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "Итоги встречи.txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1200);
  }
  return (
    <div className="result">
      <div className="tools">
        <button
          className="icon"
          title="Скопировать"
          aria-label="Скопировать результат"
          onClick={copy}
        >
          {copied ? <ClipboardCheck /> : <Copy />}
        </button>
        <button className="icon" title="Скачать TXT" aria-label="Скачать TXT" onClick={download}>
          <Download />
        </button>
      </div>
      {(hint || copied) && <div className="notice">{hint || "Результат скопирован"}</div>}
      <h3>
        <FileText />
        Резюме встречи
      </h3>
      <p>{result.summary}</p>
      <h3>
        <ListChecks />
        Задачи <small>{result.tasks.length}</small>
      </h3>
      {!result.tasks.length ? (
        <p>
          {result.mode === "demo"
            ? "Явных задач не найдено. Проверьте расшифровку."
            : "На встрече задачи не обсуждались."}
        </p>
      ) : (
        result.tasks.map((t, i) => (
          <div className="task" key={i}>
            <label>
              <input
                type="checkbox"
                checked={done.includes(i)}
                onChange={() =>
                  setDone((old) => (old.includes(i) ? old.filter((j) => j !== i) : [...old, i]))
                }
              />
              <span>
                <Check />
              </span>
              <strong>{t.action}</strong>
            </label>
            <div className="taskmeta">
              {t.owner && (
                <span>
                  <UserRound />
                  {t.owner}
                </span>
              )}
              {t.deadline && (
                <span>
                  <CalendarDays />
                  {t.deadline}
                </span>
              )}
              <details>
                <summary>
                  <Quote />
                  Цитата
                </summary>
                <blockquote>{t.quote}</blockquote>
              </details>
            </div>
          </div>
        ))
      )}
      <div className="source">
        <CheckCheck />
        {result.mode === "demo"
          ? "Демо без ИИ · Разбор по правилам"
          : result.mode === "cloudflare"
            ? "OpenAI gpt-oss-120b · Сверьте цитаты"
            : "DeepSeek V4 Flash · Сверьте цитаты"}
      </div>
    </div>
  );
}
