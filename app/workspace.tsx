"use client";
import { useEffect, useRef, useState } from "react";
import {
  AlignLeft,
  ChevronDown,
  Clipboard,
  Sun,
  Moon,
  CircleHelp,
  FileText,
  X,
  Sparkles,
  ShieldCheck,
  Trash2,
  RotateCw,
  LoaderCircle,
  CircleAlert,
  Layers,
} from "lucide-react";
import { examples, type Result } from "./examples";
import { LIMIT } from "../lib/contract.mjs";
import { Papers, Wave } from "./art";
import Report from "./report";

export default function Workspace({ mode }: { mode: Result["mode"] }) {
  const configured = mode !== "demo";
  const cloudflare = mode === "cloudflare";
  const model = cloudflare ? "OpenAI gpt-oss-120b" : "DeepSeek V4 Flash";
  const destination = cloudflare ? "Cloudflare Workers AI" : "OpenRouter";
  const [light, setLight] = useState(false);
  const [text, setText] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [invalid, setInvalid] = useState("");
  const [menu, setMenu] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const examplesBox = useRef<HTMLDivElement>(null);
  const help = useRef<HTMLDialogElement>(null);
  const output = useRef<HTMLElement>(null);
  const controller = useRef<AbortController | null>(null);

  useEffect(() => {
    try {
      setLight(localStorage.getItem("itog-theme") === "light");
    } catch {}
    function outside(e: PointerEvent) {
      if (!examplesBox.current?.contains(e.target as Node)) setMenu(false);
    }
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") setMenu(false);
    }
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
      controller.current?.abort();
    };
  }, []);
  function edit(value: string) {
    setText(value);
    setProblem("");
    setInvalid("");
    setResult(null);
  }
  async function paste() {
    try {
      const value = await navigator.clipboard.readText();
      if (!field.current?.value && !controller.current) {
        edit(value);
        if (!value.trim()) setInvalid("В буфере обмена нет текста. Вставьте расшифровку.");
      }
    } catch {
      setInvalid("Браузер закрыл доступ к буферу. Вставьте текст вручную.");
    }
    field.current?.focus();
  }
  async function run() {
    if (controller.current) return;
    if (!text.trim() || text.length > LIMIT) {
      setInvalid(
        !text.trim()
          ? "Введите текст встречи или выберите пример."
          : "Сократите текст до 20 000 символов.",
      );
      field.current?.focus();
      return;
    }
    const job = new AbortController();
    controller.current = job;
    setMenu(false);
    setBusy(true);
    setProblem("");
    setInvalid("");
    setResult(null);
    const timer = setTimeout(() => job.abort(), 51000);
    try {
      const r = await fetch("/api/summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: text.trim(), demoOnly: !configured, provider: mode }),
        signal: job.signal,
      });
      const data = (await r.json().catch(() => null)) as (Result & { error?: string }) | null;
      if (!r.ok || !data?.summary || !Array.isArray(data.tasks)) {
        setProblem(data?.error || "Сервер вернул неполный ответ. Попробуйте ещё раз.");
        return;
      }
      setResult(data);
    } catch {
      setProblem(
        job.signal.aborted
          ? "Сервер не успел ответить. Попробуйте ещё раз."
          : "Нет связи с сервером. Проверьте подключение и повторите запрос.",
      );
    } finally {
      clearTimeout(timer);
      controller.current = null;
      setBusy(false);
      if (window.matchMedia("(max-width: 800px)").matches)
        output.current?.scrollIntoView({ block: "start" });
    }
  }
  return (
    <div className={light ? "shell light" : "shell"}>
      <header>
        <nav className="container">
          <div className="brand">
            <img src="/favicon.svg" width="34" height="34" alt="" />
            Итог
          </div>
          <div className="links">
            <button className="guide" onClick={() => help.current?.showModal()}>
              <CircleHelp />
              Как это работает
            </button>
            <span className="divider" />
            <button
              className="icon"
              aria-label={light ? "Тёмная тема" : "Светлая тема"}
              onClick={() => {
                setLight(!light);
                try {
                  localStorage.setItem("itog-theme", light ? "dark" : "light");
                } catch {}
              }}
            >
              {light ? <Moon /> : <Sun />}
            </button>
          </div>
        </nav>
      </header>
      <main className="container">
        <section className="intro">
          <Wave />
          <h1>
            Итоги встречи<span>.</span>
          </h1>
          <p>Превратите расшифровку в краткое резюме и список задач.</p>
        </section>
        <div className="panels">
          <section className="panel editor" aria-labelledby="input-title">
            <div className="heading">
              <h2 id="input-title">
                <AlignLeft />
                Текст встречи
              </h2>
              <div className="samples" ref={examplesBox}>
                <button
                  className="soft"
                  type="button"
                  disabled={busy}
                  aria-expanded={menu}
                  onClick={() => setMenu(!menu)}
                >
                  Примеры
                  <ChevronDown />
                </button>
                {menu && (
                  <div className="dropdown">
                    {examples.map((x) => (
                      <button
                        key={x.title}
                        onClick={() => {
                          edit(x.text);
                          setMenu(false);
                          field.current?.focus();
                        }}
                      >
                        <FileText />
                        {x.title}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="write">
              <textarea
                autoComplete="off"
                spellCheck={false}
                aria-labelledby="input-title"
                aria-invalid={!!invalid}
                aria-describedby="validation"
                readOnly={busy}
                ref={field}
                placeholder="Вставьте расшифровку встречи сюда…"
                value={text}
                onChange={(e) => edit(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                    e.preventDefault();
                    void run();
                  }
                }}
              />
              {!text && (
                <button className="paste" onClick={paste}>
                  <Clipboard />
                  Вставить из буфера
                </button>
              )}
            </div>
            <div className="editorBottom">
              <div id="validation" role="alert">
                {invalid}
              </div>
              <div className="meta">
                <span className={text.length > LIMIT ? "warn" : ""}>
                  {text.length.toLocaleString("ru-RU")} / 20 000
                </span>
                {text && (
                  <button
                    disabled={busy}
                    onClick={() => {
                      edit("");
                      field.current?.focus();
                    }}
                  >
                    <Trash2 />
                    Очистить
                  </button>
                )}
              </div>
              <button className="primary" disabled={busy} onClick={run}>
                {busy ? (
                  <>
                    <LoaderCircle className="spin" />
                    Обрабатываем…
                  </>
                ) : problem ? (
                  <>
                    <RotateCw />
                    Повторить запрос
                  </>
                ) : (
                  <>
                    <Sparkles />
                    Подвести итоги<kbd>Ctrl ↵</kbd>
                  </>
                )}
              </button>
            </div>
          </section>
          <section
            className="panel output"
            ref={output}
            aria-labelledby="result-title"
            aria-busy={busy}
          >
            <div className="heading">
              <h2 id="result-title">
                <Layers />
                Результат
              </h2>
            </div>
            <div className="live" aria-live="polite">
              {busy ? (
                <div className="empty">
                  <LoaderCircle className="spin big" />
                  <h3>Разбираем встречу</h3>
                  <p>Ищем решения, поручения и сроки…</p>
                </div>
              ) : problem ? (
                <div className="empty failure">
                  <CircleAlert className="big" />
                  <h3>Не удалось подвести итоги</h3>
                  <p>{problem}</p>
                  <button className="soft" onClick={run}>
                    <RotateCw />
                    Повторить
                  </button>
                </div>
              ) : !result ? (
                <div className="empty">
                  <Papers />
                  <h3>Здесь появятся итоги</h3>
                  <p>
                    После обработки вы увидите резюме
                    <br />и задачи с ответственными и сроками.
                  </p>
                </div>
              ) : (
                <Report result={result} />
              )}
            </div>
          </section>
        </div>
        <footer>
          <span>
            <ShieldCheck />
            {configured
              ? `Текст отправляется в ${destination}. Не указывайте личные данные.`
              : "Приложение не хранит текст встреч"}
          </span>
          <button onClick={() => help.current?.showModal()}>
            {configured ? model : "Демо без ИИ · Разбор по правилам"}
            <CircleHelp />
          </button>
        </footer>
      </main>
      <dialog
        ref={help}
        onClick={(e) => {
          if (e.target === e.currentTarget) help.current?.close();
        }}
      >
        <div>
          <div className="heading">
            <h2>Как это работает</h2>
            <button className="icon" aria-label="Закрыть" onClick={() => help.current?.close()}>
              <X />
            </button>
          </div>
          <article>
            <p>
              Вставьте расшифровку или выберите один из примеров. Нажмите «Подвести итоги» или Ctrl
              + Enter.
            </p>
            <p>
              Проверьте поручения по цитатам из разговора. Если не назвали ответственного или срок,
              соответствующего поля не будет. Задачи можно отметить, а результат — скопировать или
              скачать.
            </p>
            <p>
              <b>{configured ? model : "Демонстрационный режим"}</b>
              <br />
              {configured
                ? `Сервер передаёт текст в ${cloudflare ? destination : "OpenRouter и поставщику модели DeepSeek"}. Используйте обезличенные данные. Возможны ошибки, проверяйте результат.`
                : "Ключ модели пока не подключён. Сервер ищет типовые формулировки на русском языке по правилам. Сложные поручения могут быть пропущены. Внешним сервисам текст не отправляется."}
            </p>
            <p>
              При редактировании исходного текста результат сбрасывается. После обновления страницы
              данные исчезнут.
            </p>
          </article>
        </div>
      </dialog>
    </div>
  );
}
