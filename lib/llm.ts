import { z } from "zod";
import type { Difficulty, GeneratedExam } from "./types";

const grammarQuestionSchema = z.object({
  question_id: z.string().min(4),
  stem: z.string().min(4),
  options: z.array(z.string().min(1)).length(4),
  answer: z.string().min(1),
  explanation: z.string().min(2)
});

const readingQuestionSchema = z.object({
  question_id: z.string().min(4),
  stem: z.string().min(4),
  options: z.array(z.string().min(1)).length(4),
  answer: z.string().min(1),
  explanation: z.string().min(2)
});

export const generatedExamSchema = z.object({
  exam_id: z.string().min(4),
  difficulty: z.custom<Difficulty>(),
  generated_at: z.string().min(8),
  grammar_questions: z.array(grammarQuestionSchema).length(10),
  reading: z.object({
    passage: z.string().min(40),
    questions: z.array(readingQuestionSchema).length(3)
  })
});

const grammarOnlySchema = z.object({
  grammar_questions: z.array(grammarQuestionSchema).min(1)
});

const readingOnlySchema = z.object({
  reading: z.object({
    passage: z.string().min(40),
    questions: z.array(readingQuestionSchema).length(3)
  })
});

export type LlmConfig = {
  apiKey: string;
  baseUrl: string;
  model: string;
  temperature: number;
  maxTokens: number;
};

export function buildPrompt(difficulty: Difficulty, grammarPoints?: string) {
  const grammarHint = grammarPoints
    ? `\n- 语法题需优先覆盖以下语法点：${grammarPoints}。`
    : "";
  return `你是英语考试命题专家。请严格输出 JSON，不要输出解释或 Markdown。\n\nJSON Schema:\n{\n  "exam_id": "string",\n  "difficulty": "${difficulty}",\n  "generated_at": "ISO8601",\n  "grammar_questions": [\n    {\n      "question_id": "string",\n      "stem": "string",\n      "options": ["A...", "B...", "C...", "D..."],\n      "answer": "A/B/C/D",\n      "explanation": "string"\n    }\n  ],\n  "reading": {\n    "passage": "string",\n    "questions": [\n      {\n        "question_id": "string",\n        "stem": "string",\n        "options": ["A...", "B...", "C...", "D..."],\n        "answer": "A/B/C/D",\n        "explanation": "string"\n      }\n    ]\n  }\n}\n\n要求：\n- 难度必须严格符合 ${difficulty}，不要降低难度或生成入门题。\n- 语法题 10 题，四选一，覆盖常见考点，选项不重复。${grammarHint}\n- 阅读文章长度随难度变化；阅读题 3 题，四选一。\n- 每题必须含正确答案与解析。\n- 所有解析必须使用中文。\n- question_id 稳定且不重复。\n- 仅输出 JSON。`;
}

export async function callLLM(config: LlmConfig, prompt: string) {
  const response = await fetch(config.baseUrl, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey}`
    },
    body: JSON.stringify({
      model: config.model,
      temperature: config.temperature,
      max_tokens: config.maxTokens,
      messages: [
        { role: "system", content: "You only output valid JSON." },
        { role: "user", content: prompt }
      ]
    })
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`LLM request failed: ${response.status} ${text}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("LLM response missing content");
  }

  return content;
}

function stripCodeFence(text: string) {
  const trimmed = text.trim();
  if (trimmed.startsWith("```")) {
    const lines = trimmed.split("\n");
    if (lines.length >= 2) {
      lines.shift();
      if (lines[lines.length - 1].startsWith("```")) {
        lines.pop();
      }
      return lines.join("\n").trim();
    }
  }
  return trimmed;
}

function extractJson(text: string) {
  const cleaned = stripCodeFence(text);
  if (cleaned.startsWith("{") && cleaned.endsWith("}")) {
    return cleaned;
  }
  const first = cleaned.indexOf("{");
  const last = cleaned.lastIndexOf("}");
  if (first !== -1 && last !== -1 && last > first) {
    return cleaned.slice(first, last + 1);
  }
  return cleaned;
}

function sanitizeJson(text: string) {
  return text
    .replace(/,\s*([}\]])/g, "$1")
    .replace(/“|”/g, "\"")
    .replace(/‘|’/g, "\"");
}

function parseJsonWithRepair(text: string) {
  const raw = extractJson(text);
  try {
    return JSON.parse(raw);
  } catch (error) {
    const repaired = sanitizeJson(raw);
    return JSON.parse(repaired);
  }
}

async function parseJsonWithLlmRepair(text: string, config: LlmConfig) {
  try {
    return parseJsonWithRepair(text);
  } catch (error) {
    const repairPrompt = `你是JSON修复器。请将以下内容修复为严格 JSON，仅输出 JSON，不要解释或 Markdown。\n\n内容：\n${text}`;
    const repaired = await callLLM(config, repairPrompt);
    return parseJsonWithRepair(repaired);
  }
}

function normalizeExam(
  payload: unknown,
  difficulty: Difficulty
): {
  exam_id: string;
  difficulty: Difficulty;
  generated_at: string;
  grammar_questions: z.infer<typeof grammarQuestionSchema>[];
  reading: z.infer<typeof readingOnlySchema>["reading"] | null;
} {
  const data = typeof payload === "object" && payload ? (payload as Record<string, unknown>) : {};
  const grammar = Array.isArray(data.grammar_questions) ? data.grammar_questions : [];
  const reading = data.reading as Record<string, unknown> | undefined;
  const grammarValid = grammar
    .map((item) => grammarQuestionSchema.safeParse(item))
    .filter((result) => result.success)
    .map((result) => result.data);
  const readingValid = readingOnlySchema.safeParse({ reading });
  return {
    exam_id: typeof data.exam_id === "string" ? data.exam_id : crypto.randomUUID(),
    difficulty,
    generated_at:
      typeof data.generated_at === "string" ? data.generated_at : new Date().toISOString(),
    grammar_questions: grammarValid,
    reading: readingValid.success ? readingValid.data.reading : null
  };
}

function buildGrammarOnlyPrompt(difficulty: Difficulty, count: number, grammarPoints?: string) {
  const grammarHint = grammarPoints
    ? `\n- 语法点需覆盖：${grammarPoints}。`
    : "";
  return `请严格输出 JSON，不要 Markdown。\n\nJSON Schema:\n{\n  \"grammar_questions\": [\n    {\n      \"question_id\": \"string\",\n      \"stem\": \"string\",\n      \"options\": [\"A...\", \"B...\", \"C...\", \"D...\"],\n      \"answer\": \"A/B/C/D\",\n      \"explanation\": \"string\"\n    }\n  ]\n}\n\n要求：\n- 生成 ${count} 道难度为 ${difficulty} 的语法选择题，不要降低难度。${grammarHint}\n- 解析必须使用中文。\n- question_id 不重复。\n- 仅输出 JSON。`;
}

function buildReadingOnlyPrompt(difficulty: Difficulty) {
  return `请严格输出 JSON，不要 Markdown。\n\nJSON Schema:\n{\n  \"reading\": {\n    \"passage\": \"string\",\n    \"questions\": [\n      {\n        \"question_id\": \"string\",\n        \"stem\": \"string\",\n        \"options\": [\"A...\", \"B...\", \"C...\", \"D...\"],\n        \"answer\": \"A/B/C/D\",\n        \"explanation\": \"string\"\n      }\n    ]\n  }\n}\n\n要求：\n- 阅读难度为 ${difficulty}。\n- 3 道阅读选择题，四选一。\n- 解析必须使用中文。\n- question_id 不重复。\n- 仅输出 JSON。`;
}

async function fetchExtraGrammar(
  config: LlmConfig,
  difficulty: Difficulty,
  count: number,
  grammarPoints?: string
) {
  const prompt = buildGrammarOnlyPrompt(difficulty, count, grammarPoints);
  const content = await callLLM(config, prompt);
  const parsed = grammarOnlySchema.parse(await parseJsonWithLlmRepair(content, config));
  return parsed.grammar_questions;
}

async function fetchReadingBlock(config: LlmConfig, difficulty: Difficulty) {
  const prompt = buildReadingOnlyPrompt(difficulty);
  const content = await callLLM(config, prompt);
  const parsed = readingOnlySchema.parse(await parseJsonWithLlmRepair(content, config));
  return parsed.reading;
}

export async function generateExamWithRetry(
  config: LlmConfig,
  prompt: string,
  difficulty: Difficulty,
  grammarPoints?: string,
  retries = 2
): Promise<GeneratedExam> {
  let lastError: Error | null = null;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const content = await callLLM(config, prompt);
      const parsed = await parseJsonWithLlmRepair(content, config);
      const normalized = normalizeExam(parsed, difficulty);
      let grammarQuestions = normalized.grammar_questions;
      let readingBlock = normalized.reading;

      if (grammarQuestions.length < 10) {
        const needed = 10 - grammarQuestions.length;
        const extra = await fetchExtraGrammar(config, normalized.difficulty, needed, grammarPoints);
        const merged = [...grammarQuestions, ...extra];
        grammarQuestions = merged.slice(0, 10);
      }

      if (!readingBlock) {
        readingBlock = await fetchReadingBlock(config, normalized.difficulty);
      }

      const rebuilt: GeneratedExam = {
        exam_id: normalized.exam_id,
        difficulty: normalized.difficulty,
        generated_at: normalized.generated_at,
        grammar_questions: grammarQuestions,
        reading: readingBlock
      };

      const finalParsed = generatedExamSchema.parse(rebuilt);
      return finalParsed;
    } catch (error) {
      lastError = error instanceof Error ? error : new Error("Unknown error");
    }
  }
  throw lastError ?? new Error("LLM failed");
}
