import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Итог — резюме встречи и задачи",
  description:
    "Превратите текст встречи в короткое резюме со списком задач. Сверьте каждую задачу с цитатой из разговора.",
  icons: { icon: "/favicon.svg" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
