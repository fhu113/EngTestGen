import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { jsonResponse } from "@/lib/http";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const userId = searchParams.get("user_id");
  const keyword = searchParams.get("q");
  if (!userId) {
    return jsonResponse({ error: "user_id required" }, { status: 400 });
  }
  let query = supabaseAdmin
    .from("wrong_book")
    .select("id,question_uid,type,stem,options,answer,explanation,passage,wrong_count,correct_count,last_wrong_at")
    .eq("user_id", userId)
    .order("last_wrong_at", { ascending: false });

  if (keyword) {
    query = query.ilike("stem", `%${keyword}%`);
  }

  const { data, error } = await query;
  if (error) {
    return jsonResponse({ error: error.message }, { status: 500 });
  }
  return jsonResponse({ items: data ?? [] });
}

export async function DELETE(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const id = searchParams.get("id");
  if (!id) {
    return jsonResponse({ error: "id required" }, { status: 400 });
  }
  const { error } = await supabaseAdmin.from("wrong_book").delete().eq("id", id);
  if (error) {
    return jsonResponse({ error: error.message }, { status: 500 });
  }
  return jsonResponse({ ok: true });
}
