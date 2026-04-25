/**
 * Database migration helper.
 *
 * Usage:
 *   npx ts-node setup-db.ts
 *
 * Requires the SUPABASE_SERVICE_ROLE_KEY and NEXT_PUBLIC_SUPABASE_URL environment
 * variables to be set. The anon key does not have DDL privileges.
 *
 * For full DDL migrations, run SQL files directly via the Supabase dashboard
 * (SQL Editor) or the Supabase CLI:
 *   supabase db push
 */
import { createClient } from '@supabase/supabase-js';
import * as fs from 'fs';
import * as path from 'path';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
  console.error("Error: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set.");
  console.error("DDL migrations require the service role key, not the anon key.");
  process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey);

async function main() {
    const migrationPath = path.join(__dirname, 'supabase/migrations/20240320000000_external_knowledge_hub.sql');

    if (!fs.existsSync(migrationPath)) {
        console.error(`Migration file not found: ${migrationPath}`);
        process.exit(1);
    }

    const sql = fs.readFileSync(migrationPath, 'utf8');
    console.log(`Running migration: ${path.basename(migrationPath)}`);

    const { error } = await supabase.rpc('exec_sql', { sql });

    if (error) {
        console.error("Migration failed:", error.message);
        console.error("Tip: If exec_sql RPC is not available, run the SQL file directly in the Supabase SQL Editor.");
        process.exit(1);
    }

    console.log("Migration completed successfully.");
}

main();
