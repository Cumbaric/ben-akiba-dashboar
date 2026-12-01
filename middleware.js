import { NextResponse } from 'next/server'
import { SESSION_COOKIE, ROLE_ADMIN, verifySessionToken } from '@/lib/session'

export async function middleware(request) {
  const { pathname } = request.nextUrl
  const role = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value)

  // Nova godina sekcija: admin ili 'nye' zaposleni
  if (pathname.startsWith('/nova-godina')) {
    if (!role) return NextResponse.redirect(new URL('/admin/login', request.url))
    return NextResponse.next()
  }

  if (pathname.startsWith('/admin') && pathname !== '/admin/login') {
    if (!role) return NextResponse.redirect(new URL('/admin/login', request.url))
    // 'nye' zaposleni nemaju pristup ostatku admin panela
    if (role !== ROLE_ADMIN) return NextResponse.redirect(new URL('/nova-godina', request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: ['/admin/:path*', '/nova-godina/:path*'],
}
