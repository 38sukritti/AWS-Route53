"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Moon,
  ShieldCheck,
  Sun,
  UserPlus,
} from "lucide-react";
import { AwsLogo } from "@/components/common/AwsLogo";
import { Button } from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import { Modal } from "@/components/common/Modal";
import { LoadingState } from "@/components/common/Loading";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { LoginFormValues, loginSchema } from "@/lib/validations";
import { ApiError } from "@/services/api";
import { authService } from "@/services/auth.service";

function LoginFormContent() {
  const { login, isAuthenticated, isLoading } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const isExpired = searchParams.get("expired") === "1";

  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isForgotOpen, setIsForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotResult, setForgotResult] = useState<{ message: string; simulated_notice: string } | null>(null);
  const [forgotLoading, setForgotLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      identifier: "",
      password: "",
      remember_me: false,
    },
  });

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace("/dashboard");
    }
  }, [isAuthenticated, isLoading, router]);

  const onSubmit = async (values: LoginFormValues) => {
    setAuthError(null);
    try {
      const user = await login({
        identifier: values.identifier.trim(),
        password: values.password,
        remember_me: values.remember_me,
      });
      showToast({
        title: "Signed in",
        message: `Welcome back, ${user.username}`,
        variant: "success",
      });
      router.replace("/dashboard");
    } catch (err) {
      const msg =
        err instanceof ApiError
          ? err.message
          : "Authentication failed. Please check your credentials.";
      setAuthError(msg);
      showToast({
        title: "Sign-in failed",
        message: msg,
        variant: "error",
      });
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail.trim()) return;
    setForgotLoading(true);
    try {
      const res = await authService.forgotPassword(forgotEmail.trim());
      setForgotResult(res);
      showToast({ title: "Simulated reset checked", message: res.message, variant: "info" });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Enter a valid email address";
      showToast({ title: "Validation error", message: msg, variant: "error" });
    } finally {
      setForgotLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#f2f3f3] dark:bg-[#0b1016] flex items-center justify-center">
        <LoadingState label="Checking active session..." />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#f2f3f3] dark:bg-[#0b1016] text-[#16191f] dark:text-[#f2f3f3]">
      <header className="h-12 bg-white dark:bg-[#161d26] border-b border-[#d5dbdb] dark:border-[#2a3644] px-4 sm:px-6 flex items-center justify-between">
        <div className="flex items-center gap-3 min-w-0">
          <Link href="/" className="flex items-center gap-2.5 shrink-0">
            <AwsLogo theme={theme === "dark" ? "light" : "dark"} className="h-7" />
          </Link>
          <span className="text-[#d5dbdb] dark:text-[#414d5c] hidden sm:inline">|</span>
          <span className="text-sm font-semibold truncate hidden sm:inline">
            Route 53 Console Sign In
          </span>
        </div>
        <div className="flex items-center gap-3 text-xs">
          <Link
            href="/"
            className="hidden sm:inline-flex items-center gap-1 text-[#545b64] dark:text-[#aab7b8] hover:text-[#16191f] dark:hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Product Overview
          </Link>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Toggle color theme"
            className="p-1.5 rounded-[4px] hover:bg-[#f2f3f3] dark:hover:bg-[#232f3e]"
          >
            {theme === "dark" ? <Sun className="h-4 w-4 text-[#ff9900]" /> : <Moon className="h-4 w-4" />}
          </button>
          <Link href="/signup" className="font-semibold text-[#0972d3] dark:text-[#539fe5] hover:underline">
            Create account
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-[920px] grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          <div className="md:col-span-7 bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[6px] p-5 sm:p-8 shadow-sm">
            <div className="flex items-center justify-between border-b border-[#eaeded] dark:border-[#2a3644] pb-4 mb-5">
              <div>
                <h1 className="text-xl font-bold">Sign in</h1>
                <p className="text-xs text-[#545b64] dark:text-[#aab7b8] mt-0.5">
                  Sign in to your local Route 53 simulation account (not an official AWS account).
                </p>
              </div>
              <AwsLogo theme={theme === "dark" ? "light" : "dark"} className="h-7 hidden sm:block" />
            </div>

            {isExpired && !authError && (
              <div className="mb-4 p-3 bg-[#fffaf0] dark:bg-[#2a2110] border border-[#8d6605]/40 rounded-[4px] flex items-start gap-2 text-xs text-[#8d6605] dark:text-[#ffbd4a]">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>Your session has expired or was signed out. Please sign in again.</span>
              </div>
            )}

            {authError && (
              <div className="mb-4 p-3 bg-[#fdf3f1] dark:bg-[#2a1212] border border-[#d91515]/40 rounded-[4px] flex items-start gap-2 text-xs text-[#d91515] dark:text-[#ff6b6b]">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              <Input
                label="Email address or username"
                type="text"
                autoComplete="username"
                placeholder="name@example.com or aws-admin"
                error={errors.identifier?.message}
                {...register("identifier")}
              />

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="login-password" className="text-[13px] font-semibold">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotResult(null);
                      setForgotEmail("");
                      setIsForgotOpen(true);
                    }}
                    className="text-xs font-medium text-[#0972d3] dark:text-[#539fe5] hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    className={`w-full h-9 sm:h-8 pl-2.5 pr-9 text-[13px] bg-white dark:bg-[#0f141a] border rounded-[4px] focus:outline-none focus:ring-1 ${
                      errors.password
                        ? "border-[#d91515] focus:border-[#d91515] focus:ring-[#d91515]"
                        : "border-[#879596] dark:border-[#414d5c] focus:border-[#0972d3] focus:ring-[#0972d3]"
                    }`}
                    {...register("password")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-[#545b64] dark:text-[#aab7b8] hover:text-[#16191f] dark:hover:text-white"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1 text-xs font-medium text-[#d91515] dark:text-[#ff6b6b]">
                    {errors.password.message}
                  </p>
                )}
              </div>

              <label className="flex items-center gap-2 text-xs cursor-pointer select-none">
                <input
                  type="checkbox"
                  className="h-3.5 w-3.5 accent-[#0972d3]"
                  {...register("remember_me")}
                />
                <span>Remember this session for 7 days</span>
              </label>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                isLoading={isSubmitting}
                className="w-full"
              >
                Sign in
              </Button>
            </form>

            <div className="mt-5 pt-4 border-t border-[#eaeded] dark:border-[#2a3644] flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[#545b64] dark:text-[#aab7b8]">New to this simulation?</span>
              <Link
                href="/signup"
                className="inline-flex items-center gap-1.5 font-semibold text-[#0972d3] dark:text-[#539fe5] hover:underline"
              >
                <UserPlus className="h-3.5 w-3.5" />
                Create a new simulation account
              </Link>
            </div>
          </div>

          <div className="md:col-span-5 space-y-4">
            <div className="bg-[#0f141a] text-white border border-[#232f3e] rounded-[6px] p-5 space-y-2.5">
              <p className="text-[11px] uppercase tracking-wider text-[#aab7b8] font-semibold">
                Network &amp; Content Delivery
              </p>
              <h2 className="text-lg font-bold">Amazon Route 53</h2>
              <p className="text-xs text-[#d5dbdb] leading-relaxed">
                Manage Public and Private Hosted Zones alongside A, AAAA, CNAME, TXT, MX, NS, PTR, SRV, and CAA records in an isolated workspace.
              </p>
            </div>

            <div className="bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[6px] p-5 space-y-3 text-xs text-[#545b64] dark:text-[#aab7b8]">
              <div className="flex items-center gap-2 text-[13px] font-bold text-[#16191f] dark:text-white">
                <ShieldCheck className="h-4 w-4 text-[#0972d3] dark:text-[#539fe5]" />
                <span>Educational Simulation Notice</span>
              </div>
              <div className="flex items-start gap-2">
                <Lock className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                <span>
                  Accounts created here belong strictly to this local SQLite simulation and are not connected to real AWS IAM.
                </span>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Modal
        isOpen={isForgotOpen}
        onClose={() => setIsForgotOpen(false)}
        title="Password recovery (Simulated)"
        subtitle="Educational console reset simulation"
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleForgotSubmit} className="space-y-4">
          <div className="flex items-start gap-2.5 p-3 bg-[#f2f8fd] dark:bg-[#1c2632] border border-[#0972d3]/30 rounded-[4px] text-xs">
            <KeyRound className="h-4 w-4 text-[#0972d3] dark:text-[#539fe5] shrink-0 mt-0.5" />
            <span>
              Enter the email address associated with your local simulation account to check the simulated recovery workflow.
            </span>
          </div>

          <Input
            label="Email address"
            type="email"
            required
            value={forgotEmail}
            onChange={(e) => setForgotEmail(e.target.value)}
            placeholder="name@example.com"
          />

          {forgotResult && (
            <div className="p-3 bg-[#f2f8f0] dark:bg-[#102517] border border-[#037f0c]/30 rounded-[4px] text-xs space-y-1">
              <p className="font-semibold text-[#037f0c] dark:text-[#4ade80]">{forgotResult.message}</p>
              <p className="text-[#545b64] dark:text-[#aab7b8]">{forgotResult.simulated_notice}</p>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-[#eaeded] dark:border-[#2a3644]">
            <Button variant="secondary" onClick={() => setIsForgotOpen(false)}>
              Close
            </Button>
            <Button type="submit" variant="primary" isLoading={forgotLoading}>
              Request simulated reset
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f2f3f3] dark:bg-[#0b1016] flex items-center justify-center">
          <LoadingState label="Loading Sign-in..." />
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
