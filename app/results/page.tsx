"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Card, Badge } from "@/components/ui";

type Answer = { question_uid: string; answer: string; is_correct: boolean };

type Question = {
  question_uid: string;
  type: "grammar" | "reading";
  stem: string;
  options: string[] | null;
  answer: string;
  explanation: string;
};

type ResultPayload = {
  exam: {
    id: string;
    difficulty: string;
    mode: string;
    total_score: number;
    grammar_score: number;
    reading_score: number;
    percent_score: number;
  };
  questions: Question[];
  answers: Answer[];
};

type WrongUpdate = { action: string; question_uid: string; reason: string };

export default function ResultsPage() {
  const searchParams = useSearchParams();
  const examId = searchParams.get("examId");
  const [result, setResult] = useState<ResultPayload | null>(null);
  const [wrongUpdates, setWrongUpdates] = useState<WrongUpdate[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!examId) {
      setError("缺少考试 ID");
      return;
    }
    const stored = sessionStorage.getItem("lastResult");
    if (stored) {
      try {
        setWrongUpdates(JSON.parse(stored).wrongUpdates || []);
      } catch (_) {
        setWrongUpdates([]);
      }
    }
    fetch(`/api/exams/${examId}/result`)
      .then((res) => res.json())
      .then((data) => {
        if (data.error) throw new Error(data.error);
        setResult(data);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "加载失败"));
  }, [examId]);

  if (error) {
    return <Card>{error}</Card>;
  }

  if (!result) {
    return <Card>加载中...</Card>;
  }

  const answerMap = new Map(result.answers.map((item) => [item.question_uid, item]));
  const wrongQuestions = result.questions.filter((item) => {
    const answer = answerMap.get(item.question_uid);
    return answer ? !answer.is_correct : false;
  });

  return (
    <div className="space-y-6">
      <Card>
        <h2 className="text-2xl font-semibold">成绩结果</h2>
        <div className="mt-4 flex flex-wrap gap-3 text-sm">
          <Badge>总分 {result.exam.total_score} / 13</Badge>
          <Badge>语法 {result.exam.grammar_score}</Badge>
          <Badge>阅读 {result.exam.reading_score}</Badge>
          <Badge>百分制 {result.exam.percent_score}</Badge>
        </div>
      </Card>

      <Card>
        <h3 className="text-lg font-semibold">错题解析</h3>
        {wrongQuestions.length === 0 ? (
          <p className="mt-4 text-sm text-slate-600">太棒了，没有错题。</p>
        ) : (
          <div className="mt-4 space-y-4">
            {wrongQuestions.map((item, index) => (
              <div key={item.question_uid} className="rounded-xl border border-slate-200 bg-white/70 p-4">
                <p className="text-sm font-semibold">
                  {index + 1}. {item.stem}
                </p>
                {item.options ? (
                  <p className="mt-2 text-xs text-slate-500">选项：{item.options.join(" / ")}</p>
                ) : null}
                <p className="mt-2 text-sm">正确答案：{item.answer}</p>
                <p className="mt-2 text-sm text-slate-700">解析：{item.explanation}</p>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card>
        <h3 className="text-lg font-semibold">错题本更新</h3>
        {wrongUpdates.length === 0 ? (
          <p className="mt-4 text-sm text-slate-600">暂无更新记录。</p>
        ) : (
          <div className="mt-4 space-y-2 text-sm text-slate-700">
            {wrongUpdates.map((update) => (
              <div key={update.question_uid}>
                {update.question_uid} - {update.reason}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
