import { supabaseAdmin } from "@/lib/supabase";
import type { LlmConfig } from "@/lib/llm";

export async function getLlmConfig() {
  const { data, error } = await supabaseAdmin
    .from("settings")
    .select("value")
    .eq("key", "llm_config")
    .single();
  if (error || !data?.value) {
    throw new Error("LLM config not set in settings");
  }
  return data.value as LlmConfig;
}
