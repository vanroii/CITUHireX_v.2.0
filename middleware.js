import { NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';

const PUBLIC = ['/', '/login', '/register']; // '/' is the public landing page
const ROLES = ['student', 'company', 'coordinator', 'admin'];

export async function middleware(request) {
  let response = NextResponse.next({ request });
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() { return request.cookies.getAll(); },
        setAll(list) {
          list.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          list.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    }
  );

  const redirect = (to) => {
    const url = request.nextUrl.clone();
    url.pathname = to;
    url.search = '';
    const r = NextResponse.redirect(url);
    response.cookies.getAll().forEach((c) => r.cookies.set(c));
    return r;
  };

  const path = request.nextUrl.pathname;
  const isPublic = PUBLIC.some((p) => path === p || path.startsWith(p + '/'));
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) return isPublic ? response : redirect('/login');

  const { data: row } = await supabase.from('users').select('role, account_status').eq('id', user.id).maybeSingle();
  if (!row || row.account_status !== 'active') {
    await supabase.auth.signOut();
    return isPublic ? response : redirect('/login');
  }

  if (isPublic) return redirect(`/${row.role}/dashboard`);

  // Role-based access (BR-01, NFR-02): a role may only open its own area.
  const seg = path.split('/')[1];
  if (ROLES.includes(seg) && seg !== row.role) return redirect('/403');
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)'],
};
