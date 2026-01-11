"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Card, Badge } from "@/components/ui";
import { DIFFICULTIES, type Difficulty, type ExamMode } from "@/lib/types";

type User = { id: string; name: string };

export default function HomePage() {
  const router = useRouter();
  const [users, setUsers] = useState<User[]>([]);
  const [userId, setUserId] = useState("");
  const [difficulty, setDifficulty] = useState<Difficulty>(DIFFICULTIES[0]);
  const [mode, setMode] = useState<ExamMode>("new");
  const [grammarPoints, setGrammarPoints] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/users")
      .then((res) => res.json())
      .then((data) => setUsers(data.users || []))
      .catch(() => setError("无法加载用户列表"));
  }, []);

  async function handleStart() {
    setError("");
    if (!userId) {
      setError("请选择用户");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/exams", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: userId,
          difficulty,
          mode,
          grammar_points: grammarPoints
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "生成试卷失败");
      }
      router.push(`/exam?examId=${data.exam.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "生成试卷失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
      <Card>
        <h2 className="text-2xl font-semibold">开始生成试卷</h2>
        <p className="mt-2 text-sm text-slate-600">
          选择用户、难度与模式，系统会实时调用模型出题并生成考试记录。
        </p>
        <div className="mt-6 grid gap-4">
          <label className="text-sm">
            用户
            <select
              className="mt-2 w-full rounded-xl border border-slate-200 bg-white/90 px-3 py-2"
              value={userId}
              onChange={(event) => setUserId(event.target.value)}
            >
              <option value="">请选择用户</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name}
                </option>
              ))}
            </select>
          </label>

          <label className="text-sm">
            难度
            <select
              className="mt-2 w-full rounded-xl border border-slate-200 bg-white/90 px-3 py-2"
              value={difficulty}
              onChange={(event) => setDifficulty(event.target.value as Difficulty)}
            >
              {DIFFICULTIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>

          <label className="text-sm">
            模式
            <select
              className="mt-2 w-full rounded-xl border border-slate-200 bg-white/90 px-3 py-2"
              value={mode}
              onChange={(event) => setMode(event.target.value as ExamMode)}
            >
              <option value="new">新卷</option>
              <option value="wrong">错题卷</option>
            </select>
          </label>

          <label className="text-sm">
            语法点（可选）
            <input
              className="mt-2 w-full rounded-xl border border-slate-200 bg-white/90 px-3 py-2 text-sm"
              placeholder="如：单复数、时态、非谓语"
              value={grammarPoints}
              onChange={(event) => setGrammarPoints(event.target.value)}
            />
          </label>
        </div>

        {error ? <p className="mt-4 text-sm text-red-600">{error}</p> : null}

        <div className="mt-6 flex items-center gap-4">
          <Button onClick={handleStart} disabled={loading}>
            {loading ? "生成中..." : "生成试卷"}
          </Button>
          <Badge>10 语法 + 1 阅读 + 3 问答</Badge>
        </div>
      </Card>

      <Card className="bg-white/70">
        <h3 className="text-lg font-semibold">功能速览</h3>
        <ul className="mt-4 space-y-3 text-sm text-slate-700">
          <li>错题自动入库，3 次做对自动移除</li>
          <li>管理员可在后台管理用户与模型配置</li>
          <li>成绩分析提供均分与趋势展示</li>
          <li>支持新卷/错题卷两种模式</li>
        </ul>
      </Card>
    </div>
  );
}
