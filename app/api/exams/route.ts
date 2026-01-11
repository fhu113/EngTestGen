import { NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { jsonResponse } from "@/lib/http";
import { DIFFICULTIES, type Difficulty, type ExamMode } from "@/lib/types";
import { buildPrompt, generateExamWithRetry } from "@/lib/llm";
import { getLlmConfig } from "@/lib/settings";

type StoredQuestion = {
  question_uid: string;
  type: "grammar" | "reading";
  stem: string;
  options: string[] | null;
  answer: string;
  explanation: string;
  passage?: string | null;
};

function normalizeOptions(options: string[] | null) {
  if (!options) return null;
  return options.map((option) =>
    option.replace(/^[A-D][\.\)\s]+/i, "").trim()
  );
}

function normalizeGrammarPoints(input: string) {
  const normalized = input
    .split(/[、,，;；]/)
    .map((item) => item.trim())
    .filter(Boolean);
  return normalized.length ? normalized.join("、") : "";
}

async function getWrongBookQuestions(userId: string) {
  const { data, error } = await supabaseAdmin
    .from("wrong_book")
    .select("question_uid,type,stem,options,answer,explanation,passage,wrong_count,correct_count,last_wrong_at")
    .eq("user_id", userId)
    .order("last_wrong_at", { ascending: false });
  if (error) {
    throw new Error(error.message);
  }
  return data ?? [];
}

function pickReadingSet(wrongs: StoredQuestion[]) {
  const reading = wrongs.filter(
    (item) => item.type === "reading" && Array.isArray(item.options) && item.options.length === 4
  );
  if (reading.length < 3) {
    return null;
  }
  const passageGroups = new Map<string, StoredQuestion[]>();
  for (const item of reading) {
    const passage = item.passage || "";
    if (!passageGroups.has(passage)) {
      passageGroups.set(passage, []);
    }
    passageGroups.get(passage)?.push(item);
  }
  for (const [passage, items] of passageGroups.entries()) {
    if (passage && items.length >= 3) {
      return { passage, questions: items.slice(0, 3) };
    }
  }
  return null;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const userId = String(body?.user_id || "");
    const difficulty = body?.difficulty as Difficulty;
    const mode = (body?.mode as ExamMode) || "new";
    const grammarPointsRaw = String(body?.grammar_points || "").trim();
    const grammarPointsValue = normalizeGrammarPoints(grammarPointsRaw);
    const grammarPoints = grammarPointsValue ? grammarPointsValue : undefined;

    if (!userId || !DIFFICULTIES.includes(difficulty)) {
      return jsonResponse({ error: "Invalid payload" }, { status: 400 });
    }

    const { data: user, error: userError } = await supabaseAdmin
      .from("users")
      .select("id")
      .eq("id", userId)
      .single();
    if (userError || !user) {
      return jsonResponse({ error: "User not found" }, { status: 404 });
    }

    let grammarQuestions: StoredQuestion[] = [];
    let readingPassage = "";
    let readingQuestions: StoredQuestion[] = [];

    if (mode === "wrong") {
      const wrongs = await getWrongBookQuestions(userId);
      grammarQuestions = wrongs
        .filter((item) => item.type === "grammar")
        .slice(0, 10);

      const readingSet = pickReadingSet(wrongs);
      if (readingSet) {
        readingPassage = readingSet.passage;
        readingQuestions = readingSet.questions;
      }

      if (grammarQuestions.length < 10 || readingQuestions.length < 3) {
        const llmConfig = await getLlmConfig();
        const prompt = buildPrompt(difficulty, grammarPoints);
        const generated = await generateExamWithRetry(
          llmConfig,
          prompt,
          difficulty,
          grammarPoints
        );

        if (grammarQuestions.length < 10) {
          const needed = 10 - grammarQuestions.length;
          const extra = generated.grammar_questions
            .filter(
              (item) =>
                !grammarQuestions.some(
                  (existing) => existing.question_uid === item.question_id
                )
            )
            .slice(0, needed)
            .map((item) => ({
              question_uid: item.question_id,
              type: "grammar" as const,
              stem: item.stem,
              options: normalizeOptions(item.options),
              answer: item.answer,
              explanation: item.explanation,
              passage: null
            }));
          grammarQuestions = [...grammarQuestions, ...extra];
        }

        if (readingQuestions.length < 3) {
          readingPassage = generated.reading.passage;
          readingQuestions = generated.reading.questions.map((item) => ({
            question_uid: item.question_id,
            type: "reading" as const,
            stem: item.stem,
            options: normalizeOptions(item.options),
            answer: item.answer,
            explanation: item.explanation,
            passage: generated.reading.passage
          }));
        }
      }
    } else {
      const llmConfig = await getLlmConfig();
      const prompt = buildPrompt(difficulty, grammarPoints);
      const generated = await generateExamWithRetry(
        llmConfig,
        prompt,
        difficulty,
        grammarPoints
      );

      grammarQuestions = generated.grammar_questions.map((item) => ({
        question_uid: item.question_id,
        type: "grammar" as const,
        stem: item.stem,
        options: normalizeOptions(item.options),
        answer: item.answer,
        explanation: item.explanation,
        passage: null
      }));

      readingPassage = generated.reading.passage;
      readingQuestions = generated.reading.questions.map((item) => ({
        question_uid: item.question_id,
        type: "reading" as const,
        stem: item.stem,
        options: normalizeOptions(item.options),
        answer: item.answer,
        explanation: item.explanation,
        passage: generated.reading.passage
      }));
    }

    const { data: exam, error: examError } = await supabaseAdmin
      .from("exams")
      .insert({
        user_id: userId,
        difficulty,
        mode,
        generated_at: new Date().toISOString(),
        reading_passage: readingPassage
      })
      .select("id,user_id,difficulty,mode,generated_at,reading_passage")
      .single();

    if (examError || !exam) {
      return jsonResponse(
        { error: examError?.message || "Failed to create exam" },
        { status: 500 }
      );
    }

    const questionRows = [...grammarQuestions, ...readingQuestions].map((item, index) => ({
      exam_id: exam.id,
      question_uid: item.question_uid,
      type: item.type,
      stem: item.stem,
      options: item.options,
      answer: item.answer,
      explanation: item.explanation,
      passage: item.passage ?? null,
      order_index: index + 1
    }));

    const { error: questionError } = await supabaseAdmin
      .from("questions")
      .insert(questionRows);
    if (questionError) {
      return jsonResponse({ error: questionError.message }, { status: 500 });
    }

    return jsonResponse({
      exam,
      grammar_questions: grammarQuestions,
      reading: {
        passage: readingPassage,
        questions: readingQuestions
      }
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "生成试卷失败";
    return jsonResponse({ error: message }, { status: 500 });
  }
}
