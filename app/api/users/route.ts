import { supabaseAdmin } from "@/lib/supabase";
import { jsonResponse } from "@/lib/http";

export async function GET() {
  const { data, error } = await supabaseAdmin
    .from("users")
    .select("id,name")
    .order("created_at", { ascending: false });
  if (error) {
    return jsonResponse({ error: error.message }, { status: 500 });
  }
  return jsonResponse({ users: data ?? [] });
}
