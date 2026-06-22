import { NextResponse } from 'next/server';

// TODO: Remove these guards as each legacy report route is migrated and restored.
export function middleware() {
  return new NextResponse(null, { status: 404 });
}

export const config = {
  matcher: [
    '/ack/:path*',
    '/adv/:path*',
    '/prc/:path*',
    '/rem/:path*',
    '/rmd/:path*',
    '/rrc/:path*',
    '/sch/:path*',
  ],
};
