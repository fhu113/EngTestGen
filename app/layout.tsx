import "./styles/globals.css";
import type { ReactNode } from "react";

export const metadata = {
  title: "English Exam Studio",
  description: "Generate and practice English exams"
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>
        <div className="min-h-screen bg-atmosphere">
          <div className="mx-auto max-w-6xl px-6 py-10">
            <header className="mb-10 flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs uppercase tracking-[0.3em] text-slate-500">
                  English Exam Studio
                </p>
                <h1 className="text-3xl font-semibold">英语试卷生成系统</h1>
              </div>
              <nav className="flex gap-4 text-sm text-slate-600">
                <a className="hover:text-ink" href="/">首页</a>
                <a className="hover:text-ink" href="/wrong-book">错题本</a>
                <a className="hover:text-ink" href="/analysis">成绩分析</a>
                <a className="hover:text-ink" href="/admin">管理后台</a>
              </nav>
            </header>
            {children}
          </div>
        </div>
      </body>
    </html>
  );
}
