import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { jsonResponse } from "@/lib/http";

export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  const { id } = params;
  const body = await request.json();
  const answers = Array.isArray(body?.answers) ? body.answers : [];

  const { data: exam, error: examError } = await supabaseAdmin
    .from("exams")
    .select("id,user_id,reading_passage")
    .eq("id", id)
    .single();
  if (examError || !exam) {
    return jsonResponse({ error: "Exam not found" }, { status: 404 });
  }

  const { data: questions, error: qError } = await supabaseAdmin
    .from("questions")
    .select("question_uid,type,stem,options,answer,explanation,passage")
    .eq("exam_id", id);

  if (qError || !questions) {
    return jsonResponse({ error: qError?.message || "Questions not found" }, { status: 500 });
  }

  const answerMap = new Map<string, string>();
  for (const item of answers) {
    if (item?.question_uid && typeof item?.answer === "string") {
      answerMap.set(item.question_uid, item.answer);
    }
  }

  let grammarScore = 0;
  let readingScore = 0;
  const answerRows = [] as Array<{
    exam_id: string;
    question_uid: string;
    answer: string;
    is_correct: boolean;
  }>;

  for (const question of questions) {
    const provided = answerMap.get(question.question_uid) || "";
    const isCorrect = provided.trim() === String(question.answer).trim();
    if (question.type === "grammar") {
      grammarScore += isCorrect ? 1 : 0;
    } else {
      readingScore += isCorrect ? 1 : 0;
    }
    answerRows.push({
      exam_id: id,
      question_uid: question.question_uid,
      answer: provided,
      is_correct: isCorrect
    });
  }

  const totalScore = grammarScore + readingScore;
  const percentScore = Math.round((totalScore / 13) * 100);

  const { error: answerError } = await supabaseAdmin
    .from("exam_answers")
    .insert(answerRows);
  if (answerError) {
    return jsonResponse({ error: answerError.message }, { status: 500 });
  }

  const { error: examUpdateError } = await supabaseAdmin
    .from("exams")
    .update({
      total_score: totalScore,
      grammar_score: grammarScore,
      reading_score: readingScore,
      percent_score: percentScore,
      submitted_at: new Date().toISOString()
    })
    .eq("id", id);

  if (examUpdateError) {
    return jsonResponse({ error: examUpdateError.message }, { status: 500 });
  }

  const wrongUpdates = [] as Array<{
    action: "insert" | "update" | "delete";
    question_uid: string;
    reason: string;
  }>;

  for (const question of questions) {
    const provided = answerMap.get(question.question_uid) || "";
    const isCorrect = provided.trim() === String(question.answer).trim();

    const { data: existing } = await supabaseAdmin
      .from("wrong_book")
      .select("id,wrong_count,correct_count")
      .eq("user_id", exam.user_id)
      .eq("question_uid", question.question_uid)
      .single();

    if (!isCorrect) {
      if (existing) {
        await supabaseAdmin
          .from("wrong_book")
          .update({
            wrong_count: existing.wrong_count + 1,
            correct_count: 0,
            last_wrong_at: new Date().toISOString()
          })
          .eq("id", existing.id);
        wrongUpdates.push({
          action: "update",
          question_uid: question.question_uid,
          reason: "再次答错，做对次数清零"
        });
      } else {
        await supabaseAdmin.from("wrong_book").insert({
          user_id: exam.user_id,
          question_uid: question.question_uid,
          type: question.type,
          stem: question.stem,
          options: question.options,
          answer: question.answer,
          explanation: question.explanation,
          passage: question.passage,
          wrong_count: 1,
          correct_count: 0,
          last_wrong_at: new Date().toISOString()
        });
        wrongUpdates.push({
          action: "insert",
          question_uid: question.question_uid,
          reason: "首次答错入库"
        });
      }
    } else if (existing) {
      const newCorrectCount = existing.correct_count + 1;
      if (newCorrectCount >= 3) {
        await supabaseAdmin.from("wrong_book").delete().eq("id", existing.id);
        wrongUpdates.push({
          action: "delete",
          question_uid: question.question_uid,
          reason: "做对 3 次自动移除"
        });
      } else {
        await supabaseAdmin
          .from("wrong_book")
          .update({ correct_count: newCorrectCount })
          .eq("id", existing.id);
        wrongUpdates.push({
          action: "update",
          question_uid: question.question_uid,
          reason: "做对次数 +1"
        });
      }
    }
  }

  return jsonResponse({
    totalScore,
    grammarScore,
    readingScore,
    percentScore,
    wrongUpdates
  });
}
