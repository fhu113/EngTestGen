"use client";

import { useEffect, useState } from "react";
import { Card, Button } from "@/components/ui";

type User = { id: string; name: string };

type WrongItem = {
  id: string;
  question_uid: string;
  type: string;
  stem: string;
  options: string[] | null;
  answer: string;
  explanation: string;
  wrong_count: number;
  correct_count: number;
  last_wrong_at: string;
};

export default function WrongBookPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [userId, setUserId] = useState("");
  const [keyword, setKeyword] = useState("");
  const [items, setItems] = useState<WrongItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/users")
      .then((res) => res.json())
      .then((data) => setUsers(data.users || []))
      .catch(() => setError("无法加载用户列表"));
  }, []);

  async function loadItems() {
    if (!userId) {
      setError("请选择用户");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ user_id: userId });
      if (keyword) params.set("q", keyword);
      const res = await fetch(`/api/wrong-book?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "加载失败");
      setItems(data.items || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "加载失败");
    } finally {
      setLoading(false);
    }
  }

  async function removeItem(id: string) {
    await fetch(`/api/wrong-book?id=${id}`, { method: "DELETE" });
    await loadItems();
  }

  return (
    <div className="space-y-6">
      <Card>
        <h2 className="text-2xl font-semibold">错题本</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-[1fr_1fr_auto]">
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
          <input
            className="rounded-xl border border-slate-200 bg-white/90 px-3 py-2 text-sm"
            placeholder="搜索题干"
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
          />
          <Button onClick={loadItems} disabled={loading}>
            {loading ? "加载中..." : "查询"}
          </Button>
        </div>
      </Card>

      {error ? <Card>{error}</Card> : null}

      <div className="space-y-4">
        {items.map((item) => (
          <Card key={item.id}>
            <p className="text-sm font-semibold">{item.stem}</p>
            {item.options ? (
              <p className="mt-2 text-xs text-slate-500">选项：{item.options.join(" / ")}</p>
            ) : null}
            <p className="mt-2 text-sm">答案：{item.answer}</p>
            <p className="mt-2 text-sm text-slate-700">解析：{item.explanation}</p>
            <p className="mt-2 text-xs text-slate-500">
              错次 {item.wrong_count} | 做对 {item.correct_count}
            </p>
            <div className="mt-3">
              <Button className="bg-sunset text-ink" onClick={() => removeItem(item.id)}>
                手动移除
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
