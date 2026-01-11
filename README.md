# English Exam Studio

英语试卷生成网站，基于 Next.js (App Router) + TypeScript + Tailwind + Supabase(Postgres)。支持 LLM 实时出卷、错题本、错题卷与成绩分析，可直接部署到 Vercel。

## 功能概览
- 用户管理（管理员后台）：增删改用户，考试前必须选择用户。
- 难度枚举：FET / PET / 雅思 / 托福 / 初中 / 高中 / 大学四级 / 大学六级。
- 固定试卷结构：10 语法单选 + 1 阅读文章 + 3 阅读问答。
- 错题本：答错自动入库，记录错次、最近时间、做对次数，按题目唯一 ID 去重。
- 错题卷：优先抽错题语法补足 10 题；阅读无错题则由 LLM 生成。
- LLM 配置：后台可配置 API Key、Base URL、Model、temperature、max_tokens。
- 出卷校验：zod 严格校验 JSON，不符合自动重试 2 次。
- 做题评分：语法 10 + 阅读 3，总分 13，含百分制换算。
- 成绩分析：最近 N 次记录、均分、趋势图。

## 目录结构
```
app/
  api/...
  analysis/
  admin/
  exam/
  results/
  wrong-book/
components/
lib/
public/
supabase/migrations/001_init.sql
```

## 本地运行
1. 安装依赖：
   ```bash
   npm install
   ```
2. 配置环境变量（参考 `.env.example`）。
3. 初始化 Supabase（见下一节），执行 SQL 迁移。
4. 启动开发服务器：
   ```bash
   npm run dev
   ```
5. 打开 `http://localhost:3000`。

## Supabase 初始化
1. 创建 Supabase 项目并获取：
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
2. 进入 SQL Editor，执行：
   ```sql
   -- 执行 supabase/migrations/001_init.sql
   ```
3. 在管理后台设置模型配置（API Key / Base URL / Model 等）。

## Vercel 部署
1. 在 Vercel 新建项目并导入仓库。
2. 设置环境变量：
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `ADMIN_PASSWORD`
3. 直接部署即可（App Router 自动支持）。

## 关键设计说明
- 全部写操作都通过 Next.js Route Handler 完成，前端不暴露 service role key。
- 错题本逻辑：答错即入库（错次 +1，做对次数清零）；做对时做对次数 +1，达到 3 次自动移除。
- LLM 输出必须是严格 JSON，使用 zod 解析失败自动重试 2 次。
- 错题卷策略：语法题优先错题补足 10；阅读若错题不足 3 则采用 LLM 生成。

## 环境变量
- `NEXT_PUBLIC_SUPABASE_URL`: Supabase API URL
- `SUPABASE_SERVICE_ROLE_KEY`: Service Role Key（仅服务端使用）
- `ADMIN_PASSWORD`: 管理员后台密码
