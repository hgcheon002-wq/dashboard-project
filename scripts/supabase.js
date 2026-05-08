import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

// 환경변수가 없으면 null 반환 → db.js가 sample.json 폴백으로 처리
export const supabase = url && key ? createClient(url, key) : null;
