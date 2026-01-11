export const DIFFICULTIES = [
  "FET",
  "PET",
  "雅思",
  "托福",
  "初中",
  "高中",
  "大学四级",
  "大学六级"
] as const;

export type Difficulty = (typeof DIFFICULTIES)[number];

export type ExamMode = "new" | "wrong";

export type GrammarQuestion = {
  question_id: string;
  stem: string;
  options: string[];
  answer: string;
  explanation: string;
};

export type ReadingQuestion = {
  question_id: string;
  stem: string;
  options: string[];
  answer: string;
  explanation: string;
};

export type GeneratedExam = {
  exam_id: string;
  difficulty: Difficulty;
  generated_at: string;
  grammar_questions: GrammarQuestion[];
  reading: {
    passage: string;
    questions: ReadingQuestion[];
  };
};

export type ExamAnswerPayload = {
  question_uid: string;
  answer: string;
};
