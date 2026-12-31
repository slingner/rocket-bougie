import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'
import { emailImage, PHOTOS_URL } from '@/lib/image-url'

export async function middleware(request: NextRequest) {
  // Emails sent before the photos moved to Cloudflare still ask for them here
  if (request.nextUrl.pathname === '/_next/image') {
    const photo = emailImage(request.nextUrl.searchParams.get('url') ?? '', 1440)
    return photo.startsWith(`${PHOTOS_URL}/`) ? NextResponse.redirect(photo, 308) : new NextResponse(null, { status: 404 })
  }

  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // Refresh the session if expired (required for Server Components to read auth)
  const { data: { user } } = await supabase.auth.getUser()

  const { pathname } = request.nextUrl
  const isAuthPage =
    pathname.startsWith('/account/login') ||
    pathname.startsWith('/account/register')

  // Admin protection
  if (pathname.startsWith('/admin')) {
    if (!user) {
      const loginUrl = new URL('/account/login', request.url)
      loginUrl.searchParams.set('redirect', pathname)
      return NextResponse.redirect(loginUrl)
    }
    const adminEmail = process.env.ADMIN_EMAIL
    if (!adminEmail || user.email !== adminEmail) {
      return NextResponse.redirect(new URL('/', request.url))
    }
  }

  // Redirect unauthenticated users trying to access protected account pages
  if (pathname.startsWith('/account') && !isAuthPage && !user) {
    const loginUrl = new URL('/account/login', request.url)
    loginUrl.searchParams.set('redirect', pathname)
    return NextResponse.redirect(loginUrl)
  }

  // Redirect already-logged-in users away from login/register
  if (isAuthPage && user) {
    return NextResponse.redirect(new URL('/account', request.url))
  }

  return supabaseResponse
}

export const config = {
  matcher: ['/account/:path*', '/auth/:path*', '/admin/:path*', '/_next/image'],
}
