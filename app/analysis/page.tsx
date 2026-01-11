"use client";

import { useEffect, useMemo, useState } from "react";
import { Card, Button, Badge } from "@/components/ui";

type User = { id: string; name: string };

type Exam = {
  id: string;
  total_score: number;
  grammar_score: number;
  reading_score: number;
  submitted_at: string;
  difficulty: string;
  mode: string;
};

type Analysis = {
  exams: Exam[];
  stats: { totalAvg: number; grammarAvg: number; readingAvg: number };
};

function TrendChart({ scores }: { scores: number[] }) {
  const points = useMemo(() => {
    if (scores.length === 0) return "";
    const maxScore = 13;
    return scores
      .map((score, index) => {
        const x = (index / Math.max(scores.length - 1, 1)) * 260 + 10;
        const y = 80 - (score / maxScore) * 60;
        return `${x},${y}`;
      })
      .join(" ");
  }, [scores]);

  return (
    <svg width="280" height="90" className="rounded-xl bg-white/70">
      <polyline points={points} fill="none" stroke="#0ea5a4" strokeWidth="3" />
    </svg>
  );
}

function BarChart({ exams }: { exams: Exam[] }) {
  const chartData = [...exams].reverse();
  const width = Math.max(280, chartData.length * 50);
  const height = 140;
  const maxScore = 13;
  const barWidth = 28;
  const gap = 22;

  return (
    <div className="overflow-x-auto">
      <svg width={width} height={height} className="rounded-xl bg-white/70">
        {chartData.map((exam, index) => {
          const score = exam.total_score || 0;
          const barHeight = (score / maxScore) * 90;
          const x = 20 + index * (barWidth + gap);
          const y = 100 - barHeight;
          const label = exam.submitted_at?.slice(5, 10);
          return (
            <g key={exam.id}>
              <rect
                x={x}
                y={y}
                width={barWidth}
                height={barHeight}
                fill="#0ea5a4"
                rx={4}
              />
              <text x={x + barWidth / 2} y={120} textAnchor="middle" fontSize="10" fill="#475569">
                {label}
              </text>
              <text x={x + barWidth / 2} y={y - 4} textAnchor="middle" fontSize="10" fill="#111827">
                {score}
              </text>
            </g>
          );
        })}
        <line x1="10" y1="100" x2={width - 10} y2="100" stroke="#e2e8f0" />
      </svg>
    </div>
  );
}

export default function AnalysisPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [userId, setUserId] = useState("");
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/users")
      .then((res) => res.json())
      .then((data) => setUsers(data.users || []))
      .catch(() => setError("无法加载用户列表"));
  }, []);

  async function loadAnalysis() {
    if (!userId) {
      setError("请选择用户");
      return;
    }
    setError("");
    const res = await fetch(`/api/analysis?user_id=${userId}&limit=12`);
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "加载失败");
      return;
    }
    setAnalysis(data);
  }

  const scores = analysis?.exams.map((exam) => exam.total_score) ?? [];

  return (
    <div className="space-y-6">
      <Card>
        <h2 className="text-2xl font-semibold">成绩分析</h2>
        <div className="mt-4 flex flex-wrap gap-3">
          <select
            className="rounded-xl border border-slate-200 bg-white/90 px-3 py-2"
            value={userId}
            onChange={(event) => setUserId(event.target.value)}
          >
            <option value="">选择用户</option>
            {users.map((user) => (
              <option key={user.id} value={user.id}>
                {user.name}
              </option>
            ))}
          </select>
          <Button onClick={loadAnalysis}>加载分析</Button>
        </div>
      </Card>

      {error ? <Card>{error}</Card> : null}

      {analysis ? (
        <Card>
          <h3 className="text-lg font-semibold">最近成绩概览</h3>
          <div className="mt-4 flex flex-wrap gap-3">
            <Badge>平均分 {analysis.stats.totalAvg}</Badge>
            <Badge>语法均分 {analysis.stats.grammarAvg}</Badge>
            <Badge>阅读均分 {analysis.stats.readingAvg}</Badge>
          </div>
          <div className="mt-6">
            <TrendChart scores={[...scores].reverse()} />
          </div>
          <div className="mt-6">
            <BarChart exams={analysis.exams} />
          </div>
        </Card>
      ) : null}

      {analysis ? (
        <Card>
          <h3 className="text-lg font-semibold">成绩列表</h3>
          <div className="mt-4 space-y-2 text-sm text-slate-700">
            {analysis.exams.map((exam) => (
              <div key={exam.id} className="flex flex-wrap items-center gap-3">
                <span>{exam.submitted_at?.slice(0, 10)}</span>
                <span>{exam.difficulty}</span>
                <span>{exam.mode === "wrong" ? "错题卷" : "新卷"}</span>
                <span>总分 {exam.total_score}/13</span>
              </div>
            ))}
          </div>
        </Card>
      ) : null}
    </div>
  );
}
