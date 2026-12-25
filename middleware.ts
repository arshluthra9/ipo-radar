
import {
  createServerClient,
  type CookieOptions,
} from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
  const protectedPaths = [
    '/dashboard',
    '/portfolio',
    '/watchlist',
    '/admin',
  ];

  const pathname = request.nextUrl.pathname;

  const isProtected = protectedPaths.some(
    (path) =>
      pathname === path || pathname.startsWith(`${path}/`)
  );

  const isAdminRoute =
    pathname === '/admin' || pathname.startsWith('/admin/');

  let response = NextResponse.next({ request });

  try {
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookieOptions: {
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
        },
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(
            cookiesToSet: {
              name: string;
              value: string;
              options: CookieOptions;
            }[]
          ) {
            cookiesToSet.forEach(({ name, value }) => {
              request.cookies.set(name, value);
            });

            response = NextResponse.next({ request });

            cookiesToSet.forEach(({ name, value, options }) => {
              response.cookies.set(name, value, options);
            });
          },
        },
      }
    );

    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();

    if (isProtected && (error || !user)) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('next', pathname);
      return NextResponse.redirect(loginUrl);
    }

    if (isAdminRoute && user) {
      const { data: adminRecord, error: adminError } =
        await supabase
          .from('admin_users')
          .select('user_id')
          .eq('user_id', user.id)
          .maybeSingle();

      if (adminError || !adminRecord) {
        return NextResponse.redirect(
          new URL('/dashboard', request.url)
        );
      }
    }

    return response;
  } catch (error) {
    console.error('Supabase middleware error:', error);

    if (isProtected) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('next', pathname);
      return NextResponse.redirect(loginUrl);
    }

    return response;
  }
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/portfolio/:path*',
    '/watchlist/:path*',
    '/admin/:path*',
  ],
};
