import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { assertAdmin } from "@/lib/auth";
import { jsonResponse } from "@/lib/http";

export async function GET(request: NextRequest) {
  if (!assertAdmin(request)) {
    return jsonResponse({ error: "Unauthorized" }, { status: 401 });
  }
  const { data, error } = await supabaseAdmin
    .from("settings")
    .select("key,value")
    .eq("key", "llm_config")
    .single();
  if (error && error.code !== "PGRST116") {
    return jsonResponse({ error: error.message }, { status: 500 });
  }
  return jsonResponse({ settings: data?.value ?? null });
}

export async function PUT(request: NextRequest) {
  if (!assertAdmin(request)) {
    return jsonResponse({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await request.json();
  const value = body?.value;
  if (!value) {
    return jsonResponse({ error: "value required" }, { status: 400 });
  }
  const { data, error } = await supabaseAdmin
    .from("settings")
    .upsert({ key: "llm_config", value })
    .select("key,value")
    .single();
  if (error) {
    return jsonResponse({ error: error.message }, { status: 500 });
  }
  return jsonResponse({ settings: data.value });
}
