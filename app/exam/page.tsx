"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button, Card } from "@/components/ui";

type Question = {
  question_uid: string;
  type: "grammar" | "reading";
  stem: string;
  options: string[] | null;
  passage?: string | null;
};

type ExamPayload = {
  exam: {
    id: string;
    difficulty: string;
    mode: string;
    generated_at: string;
    reading_passage: string;
  };
  questions: Question[];
};

export default function ExamPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const examId = searchParams.get("examId");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [exam, setExam] = useState<ExamPayload | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!examId) {
      setError("缺少考试 ID");
      setLoading(false);
      return;
    }
    fetch(`/api/exams/${examId}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.error) {
          throw new Error(data.error);
        }
        setExam(data);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "加载失败"))
      .finally(() => setLoading(false));
  }, [examId]);

  function updateAnswer(questionUid: string, value: string) {
    setAnswers((prev) => ({ ...prev, [questionUid]: value }));
  }

  async function handleSubmit() {
    if (!examId) return;
    setLoading(true);
    try {
      const payload = Object.entries(answers).map(([question_uid, answer]) => ({
        question_uid,
        answer
      }));
      const res = await fetch(`/api/exams/${examId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers: payload })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "提交失败");
      }
      sessionStorage.setItem("lastResult", JSON.stringify(data));
      router.push(`/results?examId=${examId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "提交失败");
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return <Card>加载中...</Card>;
  }

  if (error || !exam) {
    return <Card>{error || "加载失败"}</Card>;
  }

  const grammar = exam.questions.filter((q) => q.type === "grammar");
  const reading = exam.questions.filter((q) => q.type === "reading");

  return (
    <div className="space-y-6">
      <Card>
        <h2 className="text-2xl font-semibold">做题中</h2>
        <p className="mt-2 text-sm text-slate-600">
          难度：{exam.exam.difficulty} | 模式：{exam.exam.mode}
        </p>
      </Card>

      <Card>
        <h3 className="text-lg font-semibold">语法选择题（10 题）</h3>
        <div className="mt-4 space-y-5">
          {grammar.map((item, index) => (
            <div key={item.question_uid} className="rounded-xl border border-slate-200 bg-white/70 p-4">
              <p className="text-sm font-semibold">{index + 1}. {item.stem}</p>
              <div className="mt-3 grid gap-2 text-sm">
                {item.options?.map((option, optIndex) => {
                  const label = ["A", "B", "C", "D"][optIndex];
                  return (
                    <label key={option} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name={item.question_uid}
                        value={label}
                        checked={answers[item.question_uid] === label}
                        onChange={() => updateAnswer(item.question_uid, label)}
                      />
                      <span>{label}. {option}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <h3 className="text-lg font-semibold">阅读理解（1 篇文章 + 3 题）</h3>
        <div className="mt-4 rounded-xl border border-slate-200 bg-white/70 p-4 text-sm text-slate-700">
          {exam.exam.reading_passage}
        </div>
        <div className="mt-4 space-y-5">
          {reading.map((item, index) => (
            <div key={item.question_uid} className="rounded-xl border border-slate-200 bg-white/70 p-4">
              <p className="text-sm font-semibold">{index + 1}. {item.stem}</p>
              <div className="mt-3 grid gap-2 text-sm">
                {item.options?.map((option, optIndex) => {
                  const label = ["A", "B", "C", "D"][optIndex];
                  return (
                    <label key={option} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name={item.question_uid}
                        value={label}
                        checked={answers[item.question_uid] === label}
                        onChange={() => updateAnswer(item.question_uid, label)}
                      />
                      <span>{label}. {option}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {error ? <p className="text-sm text-red-600">{error}</p> : null}

      <div className="flex justify-end">
        <Button onClick={handleSubmit} disabled={loading}>
          提交答卷
        </Button>
      </div>
    </div>
  );
}
