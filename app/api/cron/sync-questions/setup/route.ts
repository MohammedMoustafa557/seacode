import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function GET() {
    try {
        const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
        const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

        if (!supabaseUrl || !supabaseKey) {
             return NextResponse.json({ success: false, message: 'Missing credentials' }, { status: 500 });
        }

        const supabase = createClient(supabaseUrl, supabaseKey);

        const sql = `
CREATE TYPE platform_source AS ENUM ('stackoverflow', 'devto', 'github_discussions', 'medium', 'reddit_tech');

CREATE TABLE IF NOT EXISTS "ExternalKnowledgeHub" (
  "id" UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  "external_id" TEXT UNIQUE,
  "platform" platform_source NOT NULL,
  "title_en" TEXT NOT NULL,
  "content_en" TEXT NOT NULL,
  "title_ar" TEXT,
  "summary_ar" TEXT,
  "ai_explanation" TEXT,
  "tags" TEXT[] DEFAULT '{}',
  "source_url" TEXT NOT NULL,
  "image_url" TEXT,
  "author_name" TEXT,
  "published_at" TIMESTAMP WITH TIME ZONE,
  "created_at" TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_knowledge_tags ON "ExternalKnowledgeHub" USING GIN ("tags");
        `;

        // Calling an rpc named exec_sql if it exists
        const { error } = await supabase.rpc('exec_sql', { query: sql });
        if (error) {
           console.log("Could not execute DDL via RPC. Fallback to assuming schema exists via migration file.", error.message);
        }

        return NextResponse.json({ success: true, message: 'Schema initialization attempted.' });
    } catch (e: any) {
        return NextResponse.json({ success: false, error: e.message }, { status: 500 });
    }
}
