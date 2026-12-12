"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  LogIn,
  Moon,
  Sun,
} from "lucide-react";
import { AwsLogo } from "@/components/common/AwsLogo";
import { Button } from "@/components/common/Button";
import { Input } from "@/components/common/Input";
import { LoadingState } from "@/components/common/Loading";
import { useAuth } from "@/hooks/useAuth";
import { useTheme } from "@/context/ThemeContext";
import { useToast } from "@/context/ToastContext";
import { RegisterFormValues, registerSchema } from "@/lib/validations";
import { ApiError } from "@/services/api";

function getPasswordStrength(password: string) {
  const checks = {
    length: password.length >= 8,
    mixedCase: /[a-z]/.test(password) && /[A-Z]/.test(password),
    number: /\d/.test(password),
    special: /[^a-zA-Z0-9]/.test(password),
  };
  const score = Object.values(checks).filter(Boolean).length;
  const label =
    score === 0 ? "Enter a password" : score <= 1 ? "Weak" : score === 2 ? "Fair" : score === 3 ? "Good" : "Strong";
  const color =
    score <= 1 ? "bg-[#d91515]" : score === 2 ? "bg-[#ec7211]" : score === 3 ? "bg-[#0972d3]" : "bg-[#037f0c]";
  return { checks, score, label, color };
}

export default function SignUpPage() {
  const { register: registerAccount, isAuthenticated, isLoading } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();
  const router = useRouter();

  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    watch,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      username: "",
      email: "",
      password: "",
      confirm_password: "",
      remember_me: true,
    },
  });

  const passwordValue = watch("password") || "";
  const strength = useMemo(() => getPasswordStrength(passwordValue), [passwordValue]);

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace("/dashboard");
    }
  }, [isAuthenticated, isLoading, router]);

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    try {
      const user = await registerAccount({
        username: values.username.trim(),
        email: values.email.trim(),
        password: values.password,
        remember_me: values.remember_me,
      });
      showToast({
        title: "Account created",
        message: `Signed in as ${user.username} (${user.aws_account_id})`,
        variant: "success",
      });
      router.replace("/dashboard");
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Could not create account";
      setServerError(msg);
      showToast({ title: "Sign-up failed", message: msg, variant: "error" });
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
            Create Simulation Account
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
          <Link href="/login" className="font-semibold text-[#0972d3] dark:text-[#539fe5] hover:underline">
            Sign in
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-[920px] grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          <div className="md:col-span-7 bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[6px] p-5 sm:p-8 shadow-sm">
            <div className="flex items-center justify-between border-b border-[#eaeded] dark:border-[#2a3644] pb-4 mb-5">
              <div>
                <h1 className="text-xl font-bold">Create simulation account</h1>
                <p className="text-xs text-[#545b64] dark:text-[#aab7b8] mt-0.5">
                  Register for this local Route 53 educational console (separate from official AWS accounts).
                </p>
              </div>
              <AwsLogo theme={theme === "dark" ? "light" : "dark"} className="h-7 hidden sm:block" />
            </div>

            {serverError && (
              <div className="mb-4 p-3 bg-[#fdf3f1] dark:bg-[#2a1212] border border-[#d91515]/40 rounded-[4px] flex items-start gap-2 text-xs text-[#d91515] dark:text-[#ff6b6b]">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{serverError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
              <Input
                label="Email address"
                type="email"
                autoComplete="email"
                placeholder="name@example.com"
                error={errors.email?.message}
                {...register("email")}
              />

              <Input
                label="Console username"
                type="text"
                autoComplete="username"
                placeholder="e.g. sukritti_singla"
                helperText="Letters, numbers, dots, underscores, and hyphens (3-64 characters)."
                error={errors.username?.message}
                {...register("username")}
              />

              <div>
                <label htmlFor="signup-password" className="block text-[13px] font-semibold mb-1">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="signup-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Minimum 8 characters"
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

                {/* Password Strength Feedback */}
                <div className="mt-2 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-[#545b64] dark:text-[#aab7b8]">Password strength</span>
                    <span className="font-semibold">{strength.label}</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1 h-1.5">
                    {[1, 2, 3, 4].map((step) => (
                      <div
                        key={step}
                        className={`rounded-full transition-colors ${
                          strength.score >= step ? strength.color : "bg-[#eaeded] dark:bg-[#2a3644]"
                        }`}
                      />
                    ))}
                  </div>
                  <ul className="grid grid-cols-2 gap-1 text-[11px] text-[#545b64] dark:text-[#aab7b8] pt-0.5">
                    {[
                      { ok: strength.checks.length, label: "8+ characters" },
                      { ok: strength.checks.mixedCase, label: "Upper & lowercase" },
                      { ok: strength.checks.number, label: "At least 1 number" },
                      { ok: strength.checks.special, label: "Special character" },
                    ].map((rule) => (
                      <li key={rule.label} className="flex items-center gap-1">
                        <Check
                          className={`h-3 w-3 ${
                            rule.ok ? "text-[#037f0c] dark:text-[#4ade80]" : "text-[#879596]"
                          }`}
                        />
                        <span className={rule.ok ? "text-[#16191f] dark:text-[#f2f3f3]" : ""}>
                          {rule.label}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                {errors.password && (
                  <p className="mt-1 text-xs font-medium text-[#d91515] dark:text-[#ff6b6b]">
                    {errors.password.message}
                  </p>
                )}
              </div>

              <Input
                label="Confirm password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Re-enter your password"
                error={errors.confirm_password?.message}
                {...register("confirm_password")}
              />

              <label className="flex items-center gap-2 text-xs cursor-pointer select-none">
                <input
                  type="checkbox"
                  className="h-3.5 w-3.5 accent-[#0972d3]"
                  {...register("remember_me")}
                />
                <span>Keep me signed in for 7 days</span>
              </label>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                isLoading={isSubmitting}
                className="w-full"
              >
                Create account and open console
              </Button>
            </form>

            <div className="mt-5 pt-4 border-t border-[#eaeded] dark:border-[#2a3644] flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-[#545b64] dark:text-[#aab7b8]">Already have an account?</span>
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 font-semibold text-[#0972d3] dark:text-[#539fe5] hover:underline"
              >
                <LogIn className="h-3.5 w-3.5" />
                Sign in to an existing account
              </Link>
            </div>
          </div>

          <div className="md:col-span-5 space-y-4">
            <div className="bg-[#0f141a] text-white border border-[#232f3e] rounded-[6px] p-5 space-y-2.5">
              <p className="text-[11px] uppercase tracking-wider text-[#aab7b8] font-semibold">
                Network &amp; Content Delivery
              </p>
              <h2 className="text-lg font-bold">Get started with Route 53</h2>
              <p className="text-xs text-[#d5dbdb] leading-relaxed">
                Your simulation account starts with an empty, private workspace and unique 12-digit Account ID so you can create your first Hosted Zone immediately.
              </p>
            </div>

            <div className="bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[6px] p-5 space-y-2.5 text-xs text-[#545b64] dark:text-[#aab7b8]">
              <p className="font-bold text-[13px] text-[#16191f] dark:text-white">
                Included in your workspace
              </p>
              <ul className="space-y-1.5">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#037f0c] shrink-0" />
                  <span>Public &amp; Private Hosted Zones (simulated VPCs)</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#037f0c] shrink-0" />
                  <span>Full CRUD for A, AAAA, CNAME, TXT, MX, NS, PTR, SRV, CAA</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#037f0c] shrink-0" />
                  <span>BIND zone import preview, JSON/BIND export, and bulk operations</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
