import { createClient } from "@supabase/supabase-js";

/** 서버에서만 쓴다. 비밀 키가 있어 브라우저 번들에 들어가면 안 된다. */
export function adminClient() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error("SUPABASE_URL과 SUPABASE_SECRET_KEY가 필요합니다.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
