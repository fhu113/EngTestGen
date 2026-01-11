"use client";

import { useEffect, useState } from "react";
import { Card, Button } from "@/components/ui";

const DEFAULT_CONFIG = {
  apiKey: "",
  baseUrl: "https://api.openai.com/v1/chat/completions",
  model: "gpt-4o-mini",
  temperature: 0.7,
  maxTokens: 1800
};

type User = { id: string; name: string };

export default function AdminPage() {
  const [password, setPassword] = useState("");
  const [users, setUsers] = useState<User[]>([]);
  const [newName, setNewName] = useState("");
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [message, setMessage] = useState("");
  const [configLoaded, setConfigLoaded] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem("adminPassword");
    if (stored) {
      setPassword(stored);
    }
  }, []);

  async function loadUsers() {
    setMessage("");
    const res = await fetch("/api/admin/users", {
      headers: { "x-admin-password": password }
    });
    const data = await res.json();
    if (!res.ok) {
      setMessage(data.error || "加载失败");
      return;
    }
    setUsers(data.users || []);
  }

  async function addUser() {
    const res = await fetch("/api/admin/users", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-admin-password": password
      },
      body: JSON.stringify({ name: newName })
    });
    const data = await res.json();
    if (!res.ok) {
      setMessage(data.error || "新增失败");
      return;
    }
    setNewName("");
    await loadUsers();
  }

  async function updateUser(id: string, name: string) {
    const res = await fetch("/api/admin/users", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "x-admin-password": password
      },
      body: JSON.stringify({ id, name })
    });
    const data = await res.json();
    if (!res.ok) {
      setMessage(data.error || "更新失败");
      return;
    }
    await loadUsers();
  }

  async function deleteUser(id: string) {
    await fetch(`/api/admin/users?id=${id}`, {
      method: "DELETE",
      headers: { "x-admin-password": password }
    });
    await loadUsers();
  }

  async function loadConfig() {
    const res = await fetch("/api/admin/settings", {
      headers: { "x-admin-password": password }
    });
    const data = await res.json();
    if (!res.ok) {
      setMessage(data.error || "加载配置失败");
      return;
    }
    if (data.settings) {
      setConfig({ ...DEFAULT_CONFIG, ...data.settings });
      setConfigLoaded(true);
      setMessage("已加载现有配置，可编辑后保存");
      return;
    }
    setConfigLoaded(false);
    setMessage("暂无已保存配置，可直接新增");
  }

  async function saveConfig() {
    const res = await fetch("/api/admin/settings", {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "x-admin-password": password
      },
      body: JSON.stringify({ value: config })
    });
    const data = await res.json();
    if (!res.ok) {
      setMessage(data.error || "保存失败");
      return;
    }
    setConfigLoaded(true);
    setMessage("配置已保存，可继续编辑");
  }

  function persistPassword(value: string) {
    setPassword(value);
    localStorage.setItem("adminPassword", value);
  }

  useEffect(() => {
    if (password) {
      loadConfig();
    }
  }, [password]);

  return (
    <div className="space-y-6">
      <Card>
        <h2 className="text-2xl font-semibold">管理后台</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-[1fr_auto_auto]">
          <input
            className="rounded-xl border border-slate-200 bg-white/90 px-3 py-2"
            type="password"
            placeholder="管理员密码"
            value={password}
            onChange={(event) => persistPassword(event.target.value)}
          />
          <Button onClick={loadUsers}>加载用户</Button>
          <Button className="bg-sunset text-ink" onClick={loadConfig}>
            加载模型配置
          </Button>
        </div>
        {message ? <p className="mt-3 text-sm text-slate-600">{message}</p> : null}
      </Card>

      <Card>
        <h3 className="text-lg font-semibold">用户管理</h3>
        <div className="mt-4 flex flex-wrap gap-3">
          <input
            className="rounded-xl border border-slate-200 bg-white/90 px-3 py-2 text-sm"
            placeholder="新用户名称"
            value={newName}
            onChange={(event) => setNewName(event.target.value)}
          />
          <Button onClick={addUser}>新增用户</Button>
        </div>
        <div className="mt-4 space-y-3 text-sm">
          {users.map((user) => (
            <div key={user.id} className="flex flex-wrap items-center gap-3">
              <input
                className="rounded-xl border border-slate-200 bg-white/90 px-3 py-2"
                defaultValue={user.name}
                onBlur={(event) => updateUser(user.id, event.target.value)}
              />
              <Button className="bg-sunset text-ink" onClick={() => deleteUser(user.id)}>
                删除
              </Button>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <h3 className="text-lg font-semibold">模型配置</h3>
        <p className="mt-2 text-xs text-slate-500">
          {configLoaded ? "当前为已保存配置，可直接编辑后保存。" : "当前为新配置。"}
        </p>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <input
            className="rounded-xl border border-slate-200 bg-white/90 px-3 py-2 text-sm"
            placeholder="API Key"
            value={showApiKey ? config.apiKey : maskApiKey(config.apiKey)}
            readOnly={!showApiKey}
            onChange={(event) => setConfig({ ...config, apiKey: event.target.value })}
          />
          <div className="flex items-center gap-3 text-xs text-slate-600">
            <input
              id="show-api-key"
              type="checkbox"
              checked={showApiKey}
              onChange={(event) => setShowApiKey(event.target.checked)}
            />
            <label htmlFor="show-api-key">显示完整 API Key 后可编辑</label>
          </div>
          <input
            className="rounded-xl border border-slate-200 bg-white/90 px-3 py-2 text-sm"
            placeholder="Base URL"
            value={config.baseUrl}
            onChange={(event) => setConfig({ ...config, baseUrl: event.target.value })}
          />
          <input
            className="rounded-xl border border-slate-200 bg-white/90 px-3 py-2 text-sm"
            placeholder="Model"
            value={config.model}
            onChange={(event) => setConfig({ ...config, model: event.target.value })}
          />
          <input
            className="rounded-xl border border-slate-200 bg-white/90 px-3 py-2 text-sm"
            placeholder="Temperature"
            type="number"
            value={config.temperature}
            onChange={(event) =>
              setConfig({ ...config, temperature: Number(event.target.value) })
            }
          />
          <input
            className="rounded-xl border border-slate-200 bg-white/90 px-3 py-2 text-sm"
            placeholder="Max tokens"
            type="number"
            value={config.maxTokens}
            onChange={(event) =>
              setConfig({ ...config, maxTokens: Number(event.target.value) })
            }
          />
        </div>
        <div className="mt-4">
          <Button onClick={saveConfig}>保存配置</Button>
        </div>
      </Card>
    </div>
  );
}

function maskApiKey(value: string) {
  if (!value) return "";
  if (value.length <= 8) return "*".repeat(value.length);
  const head = value.slice(0, 4);
  const tail = value.slice(-4);
  return `${head}${"*".repeat(value.length - 8)}${tail}`;
}
