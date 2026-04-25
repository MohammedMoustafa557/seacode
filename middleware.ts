import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Define the roles
type UserRole = "student" | "instructor" | "parent" | "admin";

// Define protected paths and the roles that can access them
const protectedRoutes: Record<string, UserRole[]> = {
  "/dashboard": ["student", "admin"],
  "/classroom": ["student", "admin"],
  "/workspace": ["student", "instructor", "admin"],
  "/tournament": ["student", "instructor", "admin"],
  "/instructor": ["instructor", "admin"],
  "/admin": ["admin"],
  "/parent": ["parent", "admin"],
};

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions) {
          request.cookies.set({ name, value, ...options });
          response = NextResponse.next({
            request: { headers: request.headers },
          });
          response.cookies.set({ name, value, ...options });
        },
        remove(name: string, options: CookieOptions) {
          request.cookies.set({ name, value: "", ...options });
          response = NextResponse.next({
            request: { headers: request.headers },
          });
          response.cookies.set({ name, value: "", ...options });
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { pathname } = request.nextUrl;

  const isProtectedRoute = Object.keys(protectedRoutes).some((route) =>
    pathname.startsWith(route)
  );

  if (!isProtectedRoute) {
    return response; // Not a protected route, continue
  }

  // If user is not logged in and tries to access a protected route
  if (!user) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // If user is logged in
  const userRole = user.user_metadata?.role as UserRole;

  // Find the route configuration that matches the current path
  const matchingRoute = Object.keys(protectedRoutes).find((route) =>
    pathname.startsWith(route)
  );

  if (matchingRoute) {
    const allowedRoles = protectedRoutes[matchingRoute];

    // If the user's role is not in the list of allowed roles for this route
    if (!allowedRoles.includes(userRole)) {
      // Redirect them to their own dashboard
      const dashboardPaths: Record<string, string> = {
        student: "/dashboard",
        instructor: "/instructor/dashboard",
        admin: "/admin/dashboard",
        parent: "/parent/dashboard",
      };
      const userDashboard = dashboardPaths[userRole] || "/login"; // Fallback to login
      return NextResponse.redirect(new URL(userDashboard, request.url));
    }
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static, _next/image, favicon.ico (static files)
     * - /login, /register, etc. (public pages)
     */
    "/((?!_next/static|_next/image|favicon.ico|login|register|forgot-password).*)",
  ],
};
