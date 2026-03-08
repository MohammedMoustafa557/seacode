"use client";

import type React from "react";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

// UI Components
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Eye, EyeOff, Github, Loader2, Waves } from "lucide-react";

// Types
import type { UserRole } from "@/contexts/auth-context";

export function LoginForm() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // State for Form Fields
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("student");

  // State for Errors
  const [error, setError] = useState<string | null>(null);

  const performLogin = async (emailInput: string, passwordInput: string) => {
    setIsLoading(true);
    setError(null);

    try {
      // 1. تسجيل الدخول بالباسورد (Level 1)
      const { data, error } = await supabase.auth.signInWithPassword({
        email: emailInput,
        password: passwordInput,
      });

      if (error) {
        throw error;
      }

      // 2. 🛡️ التحقق من الـ 2FA (الجزء الجديد)
      // بنجيب قائمة عوامل الأمان للمستخدم ده
     const { data: factors } = await supabase.auth.mfa.listFactors();
      
      // التصحيح هنا: factor_type (snake_case)
      const hasVerifiedMFA = factors?.all?.some(
        (f) => f.factor_type === 'totp' && f.status === 'verified'
      );

      if (hasVerifiedMFA) {
        console.log("User has 2FA enabled. Redirecting to verification...");
        router.push("/login/verify");
        return;
      }

      // 3. التوجيه العادي (لو معندوش 2FA)
      const userRole = data.user?.user_metadata?.role as UserRole;

      if (!userRole) {
        console.error("User role not found. Defaulting to /dashboard.");
        router.push("/dashboard");
        router.refresh();
        return;
      }

      const dashboardPaths: Record<UserRole, string> = {
        student: "/dashboard",
        instructor: "/instructor/dashboard",
        admin: "/admin/dashboard",
        parent: "/parent/dashboard",
      };

      const destination = dashboardPaths[userRole] || "/dashboard";

      console.log(`Login Successful (${userRole}). Redirecting to ${destination}`);
      router.push(destination);
      router.refresh();

    } catch (err: any) {
      setError(err.message || "Invalid login credentials");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await performLogin(email, password);
  };

  const handleQuickLogin = async (demoRole: UserRole) => {
    const emails: Record<UserRole, string> = {
      student: "student@seacode.com",
      instructor: "instructor@seacode.com",
      parent: "parent@seacode.com",
      admin: "admin@seacode.com",
    };
    await performLogin(emails[demoRole], "demo123");
  };
  const handleGithubLogin = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'github',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (error) throw error;

    } catch (err: any) {
      setError(err.message || "Failed to log in with GitHub");
      setIsLoading(false);
    }
  };
  const handleGoogleLogin = async () => {
    setIsLoading(true);
    setError(null);

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          },
        },
      });

      if (error) throw error;

    } catch (err: any) {
      setError(err.message || "Failed to log in with Google");
      setIsLoading(false);
    }
  };
  return (
    <div className="space-y-6">
      {/* Mobile Logo */}
      <div className="flex items-center justify-center gap-2 lg:hidden">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
          <Waves className="h-6 w-6 text-primary-foreground" />
        </div>
        <span className="text-xl font-bold text-foreground">
          Sea Code Academy
        </span>
      </div>

      <div className="space-y-2 text-center lg:text-left">
        <h2 className="text-2xl font-bold text-foreground">Welcome back</h2>
        <p className="text-muted-foreground">
          Sign in to continue your learning journey
        </p>
      </div>

      {error && (
        <div className="p-3 text-sm text-red-500 bg-red-50 rounded-md border border-red-200 text-center">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            <Link
              href="/forgot-password"
              className="text-sm text-primary hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Role Select (Visual Only) */}
        <div className="space-y-2">
          <Label htmlFor="role">I am a</Label>
          <Select
            value={role}
            onValueChange={(value: UserRole) => setRole(value)}
          >
            <SelectTrigger id="role">
              <SelectValue placeholder="Select your role" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="student">Student</SelectItem>
              <SelectItem value="instructor">Instructor</SelectItem>
              <SelectItem value="parent">Parent</SelectItem>
              <SelectItem value="admin">Administrator</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <Checkbox id="remember" />
          <Label htmlFor="remember" className="text-sm font-normal">
            Remember me for 30 days
          </Label>
        </div>

        <Button type="submit" className="w-full" disabled={isLoading}>
          {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Sign in
        </Button>
      </form>

      {/* Demo Login Buttons */}
      <div className="space-y-3">
        <p className="text-center text-xs text-muted-foreground">
          Quick Demo Login (Requires Users in DB)
        </p>
        <div className="grid grid-cols-2 gap-2">
          {(["student", "instructor", "parent", "admin"] as UserRole[]).map(
            (r) => (
              <Button
                key={r}
                variant="outline"
                size="sm"
                className="bg-transparent text-xs capitalize"
                onClick={() => handleQuickLogin(r)}
                disabled={isLoading}
              >
                {r} Demo
              </Button>
            )
          )}
        </div>
      </div>

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <Separator />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-background px-2 text-muted-foreground">
            Or continue with
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <Button
            variant="outline"
            className="w-full bg-transparent"
            onClick={handleGoogleLogin}
            disabled={isLoading}
            type="button"
        >
           <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
             <path fill="currentColor" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
             <path fill="currentColor" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
             <path fill="currentColor" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
             <path fill="currentColor" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
           </svg>
           Google
        </Button>
        <Button
            variant="outline"
            className="w-full bg-transparent"
            onClick={handleGithubLogin}
            disabled={isLoading}
            type="button"
        >
          <Github className="mr-2 h-4 w-4" />
          GitHub
        </Button>
      </div>

      <p className="text-center text-sm text-muted-foreground">
        Don&apos;t have an account?{" "}
        <Link
          href="/register"
          className="font-medium text-primary hover:underline"
        >
          Sign up
        </Link>
      </p>
    </div>
  );
}