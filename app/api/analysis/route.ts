import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { jsonResponse } from "@/lib/http";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const userId = searchParams.get("user_id");
  const limit = Number(searchParams.get("limit") || 10);
  if (!userId) {
    return jsonResponse({ error: "user_id required" }, { status: 400 });
  }

  const { data, error } = await supabaseAdmin
    .from("exams")
    .select("id,difficulty,mode,generated_at,submitted_at,total_score,grammar_score,reading_score,percent_score")
    .eq("user_id", userId)
    .not("submitted_at", "is", null)
    .order("submitted_at", { ascending: false })
    .limit(limit);

  if (error) {
    return jsonResponse({ error: error.message }, { status: 500 });
  }

  const exams = data ?? [];
  const totalAvg = exams.length
    ? exams.reduce((sum, item) => sum + (item.total_score || 0), 0) / exams.length
    : 0;
  const grammarAvg = exams.length
    ? exams.reduce((sum, item) => sum + (item.grammar_score || 0), 0) / exams.length
    : 0;
  const readingAvg = exams.length
    ? exams.reduce((sum, item) => sum + (item.reading_score || 0), 0) / exams.length
    : 0;

  return jsonResponse({
    exams,
    stats: {
      totalAvg: Number(totalAvg.toFixed(2)),
      grammarAvg: Number(grammarAvg.toFixed(2)),
      readingAvg: Number(readingAvg.toFixed(2))
    }
  });
}
