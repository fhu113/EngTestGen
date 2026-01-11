import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { jsonResponse } from "@/lib/http";

export async function GET(_request: NextRequest, { params }: { params: { id: string } }) {
  const { id } = params;
  const { data: exam, error: examError } = await supabaseAdmin
    .from("exams")
    .select("id,user_id,difficulty,mode,generated_at,reading_passage,total_score,grammar_score,reading_score,percent_score")
    .eq("id", id)
    .single();
  if (examError || !exam) {
    return jsonResponse({ error: "Exam not found" }, { status: 404 });
  }

  const { data: questions, error: qError } = await supabaseAdmin
    .from("questions")
    .select("question_uid,type,stem,options,answer,explanation,passage,order_index")
    .eq("exam_id", id)
    .order("order_index", { ascending: true });
  if (qError) {
    return jsonResponse({ error: qError.message }, { status: 500 });
  }

  const { data: answers, error: aError } = await supabaseAdmin
    .from("exam_answers")
    .select("question_uid,answer,is_correct")
    .eq("exam_id", id);
  if (aError) {
    return jsonResponse({ error: aError.message }, { status: 500 });
  }

  return jsonResponse({ exam, questions: questions ?? [], answers: answers ?? [] });
}
