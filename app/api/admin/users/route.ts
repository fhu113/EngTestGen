import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { assertAdmin } from "@/lib/auth";
import { jsonResponse } from "@/lib/http";

export async function GET(request: NextRequest) {
  if (!assertAdmin(request)) {
    return jsonResponse({ error: "Unauthorized" }, { status: 401 });
  }
  const { data, error } = await supabaseAdmin
    .from("users")
    .select("id,name,created_at")
    .order("created_at", { ascending: false });
  if (error) {
    return jsonResponse({ error: error.message }, { status: 500 });
  }
  return jsonResponse({ users: data });
}

export async function POST(request: NextRequest) {
  if (!assertAdmin(request)) {
    return jsonResponse({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await request.json();
  const name = String(body?.name || "").trim();
  if (!name) {
    return jsonResponse({ error: "Name required" }, { status: 400 });
  }
  const { data, error } = await supabaseAdmin
    .from("users")
    .insert({ name })
    .select("id,name,created_at")
    .single();
  if (error) {
    return jsonResponse({ error: error.message }, { status: 500 });
  }
  return jsonResponse({ user: data });
}

export async function PUT(request: NextRequest) {
  if (!assertAdmin(request)) {
    return jsonResponse({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await request.json();
  const id = String(body?.id || "");
  const name = String(body?.name || "").trim();
  if (!id || !name) {
    return jsonResponse({ error: "id and name required" }, { status: 400 });
  }
  const { data, error } = await supabaseAdmin
    .from("users")
    .update({ name })
    .eq("id", id)
    .select("id,name,created_at")
    .single();
  if (error) {
    return jsonResponse({ error: error.message }, { status: 500 });
  }
  return jsonResponse({ user: data });
}

export async function DELETE(request: NextRequest) {
  if (!assertAdmin(request)) {
    return jsonResponse({ error: "Unauthorized" }, { status: 401 });
  }
  const { searchParams } = request.nextUrl;
  const id = searchParams.get("id");
  if (!id) {
    return jsonResponse({ error: "id required" }, { status: 400 });
  }
  const { error } = await supabaseAdmin.from("users").delete().eq("id", id);
  if (error) {
    return jsonResponse({ error: error.message }, { status: 500 });
  }
  return jsonResponse({ ok: true });
}
