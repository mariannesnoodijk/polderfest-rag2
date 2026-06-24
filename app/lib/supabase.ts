import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  throw new Error(
    "Ontbrekende env vars: SUPABASE_URL en SUPABASE_SERVICE_ROLE_KEY. " +
      "Zet ze in .env.local (lokaal) of Vercel project settings (productie).",
  );
}

export const supabase = createClient(url, key);
