CREATE TYPE platform_source AS ENUM ('stackoverflow', 'devto', 'github_discussions', 'medium', 'reddit_tech');

CREATE TABLE "ExternalKnowledgeHub" (
  "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "external_id" TEXT UNIQUE, -- Unique ID from the source to prevent duplicates
  "platform" platform_source NOT NULL,
  "title_en" TEXT NOT NULL,
  "content_en" TEXT NOT NULL, -- Markdown/HTML content
  "title_ar" TEXT, -- AI Generated Arabic Title
  "summary_ar" TEXT, -- AI Generated TL;DR in Arabic
  "ai_explanation" TEXT, -- Detailed AI breakdown of the solution
  "tags" TEXT[] DEFAULT '{}',
  "source_url" TEXT NOT NULL,
  "image_url" TEXT,
  "author_name" TEXT,
  "published_at" TIMESTAMP WITH TIME ZONE,
  "created_at" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_knowledge_tags ON "ExternalKnowledgeHub" USING GIN ("tags");
