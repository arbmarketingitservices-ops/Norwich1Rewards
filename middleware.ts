import { NextResponse, type NextRequest } from "next/server";
import { hasHostedPreviewPassword, hasPreviewAccess } from "@/lib/fixsnap-preview";

export async function middleware(request: NextRequest) {
  if (!hasHostedPreviewPassword()) return NextResponse.next();
  if (await hasPreviewAccess(request)) {
    const response = NextResponse.next();
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  }
  return new NextResponse("Sign in to the OneARBTech preview.", {
    status: 401,
    headers: {
      "WWW-Authenticate": 'Basic realm="OneARBTech preview", charset="UTF-8"',
      "Cache-Control": "private, no-store",
    },
  });
}

export const config = { matcher: "/:path*" };
