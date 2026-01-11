create extension if not exists "pgcrypto";

create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamp with time zone default now()
);

create table if not exists exams (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  difficulty text not null,
  mode text not null,
  generated_at timestamp with time zone not null,
  submitted_at timestamp with time zone,
  reading_passage text,
  total_score int,
  grammar_score int,
  reading_score int,
  percent_score int
);

create table if not exists questions (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references exams(id) on delete cascade,
  question_uid text not null,
  type text not null,
  stem text not null,
  options jsonb,
  answer text not null,
  explanation text not null,
  passage text,
  order_index int not null
);

create table if not exists exam_answers (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references exams(id) on delete cascade,
  question_uid text not null,
  answer text not null,
  is_correct boolean not null,
  created_at timestamp with time zone default now()
);

create table if not exists wrong_book (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  question_uid text not null,
  type text not null,
  stem text not null,
  options jsonb,
  answer text not null,
  explanation text not null,
  passage text,
  wrong_count int not null default 0,
  correct_count int not null default 0,
  last_wrong_at timestamp with time zone
);

create table if not exists settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamp with time zone default now()
);

create unique index if not exists wrong_book_unique
  on wrong_book(user_id, question_uid);

create index if not exists questions_exam_idx on questions(exam_id);
create index if not exists exams_user_idx on exams(user_id);
create index if not exists wrong_book_user_idx on wrong_book(user_id);
