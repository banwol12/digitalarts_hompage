import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config';

export { SUPABASE_URL, SUPABASE_ANON_KEY };

/* supabase-js 는 로그인과 쓰기에만 필요하다. 공개 화면은 fetch 로만 읽으므로(siteGlobals.js) 처음 쓰일 때 따로 받아 온다 —
   전에는 모든 페이지가 열리자마자 받아서 클라이언트를 만들었다. 클라이언트는 하나만 둔다 (로그인 세션 공유) */
let loading = null;

export function loadSupabase() {
  if (!loading) {
    loading = import('@supabase/supabase-js').then(({ createClient }) => createClient(SUPABASE_URL, SUPABASE_ANON_KEY));
    loading.catch(() => { loading = null; });   /* 못 받았으면(연결 끊김) 다음에 다시 받는다 */
  }
  return loading;
}
