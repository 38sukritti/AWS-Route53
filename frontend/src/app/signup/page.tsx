"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  Check,
  Eye,
  EyeOff,
  Info,
  Moon,
  Sun,
} from "lucide-react";
import { AwsAuthBackdrop, AwsSignupGraphic } from "@/components/common/AwsAuthBackdrop";
import { AwsLogo } from "@/components/common/AwsLogo";
import { Button } from "@/components/common/Button";
import { Modal } from "@/components/common/Modal";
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
  const [compareOpen, setCompareOpen] = useState(false);
  const [noticeModal, setNoticeModal] = useState<"privacy" | "cookie" | null>(null);

  const {
    register,
    watch,
    setValue,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      username: "",
      email: "",
      password: "",
      confirm_password: "",
      user_type: "root",
      remember_me: true,
    },
  });

  const passwordValue = watch("password") || "";
  const userType = watch("user_type") || "root";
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
        user_type: values.user_type,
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

  return (
    <div className="relative min-h-screen flex flex-col bg-white dark:bg-[#0b1016] text-[#16191f] dark:text-[#f2f3f3]">
      <AwsAuthBackdrop variant="signup" />

      {/* Centered AWS Logo + utility bar */}
      <header className="relative z-10 w-full max-w-[980px] mx-auto px-4 sm:px-8 pt-6 pb-3 flex items-center justify-between">
        <Link
          href="/"
          className="text-xs font-medium text-[#545b64] dark:text-[#aab7b8] hover:text-[#0972d3] dark:hover:text-[#539fe5]"
        >
          Route 53 Overview
        </Link>

        <Link href="/" aria-label="AWS Home" className="inline-flex items-center">
          <AwsLogo theme={theme === "dark" ? "light" : "dark"} className="h-9" />
        </Link>

        <button
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle color theme"
          className="p-2 rounded-full border border-[#d5dbdb] dark:border-[#2a3644] bg-white/80 dark:bg-[#161d26]/80 hover:bg-[#f2f3f3] dark:hover:bg-[#232f3e]"
        >
          {theme === "dark" ? <Sun className="h-4 w-4 text-[#ff9900]" /> : <Moon className="h-4 w-4" />}
        </button>
      </header>

      <main className="relative z-10 flex-1 flex flex-col items-center px-4 py-4 sm:py-6">
        {/* Top blue AWS information box matching signup screenshot */}
        <div className="w-full max-w-[740px] rounded-[12px] border border-[#0972d3] bg-[#f2f8fd] dark:bg-[#0e2236] px-4 py-3.5 text-[13px] leading-relaxed text-[#16191f] dark:text-[#e6edf5] flex items-start gap-2.5">
          <Info className="h-4 w-4 text-[#0972d3] dark:text-[#539fe5] shrink-0 mt-1" />
          <div className="space-y-1">
            <p>
              <strong>Create an AWS Route 53 Console account</strong> with isolated Hosted Zones, automatic apex NS &amp; SOA record generation, and support for all DNS record types.
            </p>
            <p>
              Choose <strong>Root user</strong> for primary account ownership or <strong>IAM user</strong> for daily DNS operator access.{" "}
              <button
                type="button"
                onClick={() => setCompareOpen(true)}
                className="text-[#0972d3] dark:text-[#539fe5] underline font-medium hover:opacity-80"
              >
                Compare sign-up options
              </button>{" "}
              to figure out what sign up is right for you.
            </p>
          </div>
        </div>

        {/* Split main sign-up layout matching reference screenshot */}
        <div className="w-full max-w-[820px] mt-8 grid grid-cols-1 md:grid-cols-12 gap-8 items-start pb-10">
          {/* Left column: headline + isometric line-art illustration */}
          <div className="md:col-span-5 md:pr-4 flex flex-col items-start">
            <h1 className="text-[22px] font-bold leading-snug text-[#16191f] dark:text-white">
              Manage DNS routing and Hosted Zones seamlessly
            </h1>
            <p className="text-[13px] text-[#545b64] dark:text-[#aab7b8] mt-3 leading-relaxed">
              Provision Public &amp; Private Hosted Zones, import BIND zone files, and manage A, AAAA, CNAME, TXT, MX, NS, PTR, SRV, CAA, and SOA records backed by persistent SQLite storage.
            </p>
            <AwsSignupGraphic />
          </div>

          {/* Right column: Sign up form with vertical hairline divider */}
          <div className="md:col-span-7 md:border-l md:border-[#eaeded] md:dark:border-[#2a3644] md:pl-8">
            <div className="bg-white/95 dark:bg-[#161d26]/95 border border-[#eaeded] md:border-0 dark:border-[#2a3644] rounded-[12px] p-5 md:p-0">
              <h2 className="text-[22px] font-bold text-[#16191f] dark:text-white">
                Sign up for AWS Route 53
              </h2>

              {serverError && (
                <div className="mt-4 p-3 bg-[#fdf3f1] dark:bg-[#2a1212] border border-[#d91515]/40 rounded-[6px] flex items-start gap-2 text-xs text-[#d91515] dark:text-[#ff6b6b]">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{serverError}</span>
                </div>
              )}

              <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-4" noValidate>
                {/* Root vs IAM User type */}
                <div>
                  <span className="block text-[13px] font-bold text-[#16191f] dark:text-[#f2f3f3] mb-1.5">
                    Account user type
                  </span>
                  <div className="grid grid-cols-2 gap-2.5">
                    <label
                      className={`flex items-center gap-2 p-2.5 rounded-[8px] border cursor-pointer text-xs ${
                        userType === "root"
                          ? "border-[#0972d3] bg-[#f2f8fd] dark:bg-[#0d2236] font-semibold"
                          : "border-[#aab7b8] dark:border-[#3c4a5a]"
                      }`}
                    >
                      <input
                        type="radio"
                        name="signup_user_type"
                        checked={userType === "root"}
                        onChange={() => setValue("user_type", "root")}
                        className="accent-[#0972d3]"
                      />
                      <span>Root user</span>
                    </label>
                    <label
                      className={`flex items-center gap-2 p-2.5 rounded-[8px] border cursor-pointer text-xs ${
                        userType === "iam"
                          ? "border-[#0972d3] bg-[#f2f8fd] dark:bg-[#0d2236] font-semibold"
                          : "border-[#aab7b8] dark:border-[#3c4a5a]"
                      }`}
                    >
                      <input
                        type="radio"
                        name="signup_user_type"
                        checked={userType === "iam"}
                        onChange={() => setValue("user_type", "iam")}
                        className="accent-[#0972d3]"
                      />
                      <span>IAM user</span>
                    </label>
                  </div>
                </div>

                {/* Email */}
                <div>
                  <label
                    htmlFor="signup-email"
                    className="block text-[13px] font-bold text-[#16191f] dark:text-[#f2f3f3]"
                  >
                    {userType === "root" ? "Root user email address" : "IAM user email address"}
                  </label>
                  <p className="text-[11px] text-[#545b64] dark:text-[#aab7b8] mt-0.5 mb-1.5">
                    Used for account recovery and as described in the{" "}
                    <button
                      type="button"
                      onClick={() => setNoticeModal("privacy")}
                      className="text-[#0972d3] dark:text-[#539fe5] underline"
                    >
                      AWS Privacy Notice
                    </button>
                    .
                  </p>
                  <input
                    id="signup-email"
                    type="email"
                    autoComplete="email"
                    placeholder="name@company.com"
                    className={`w-full h-9 px-3 text-[13px] rounded-[6px] border bg-white dark:bg-[#0f141a] focus:outline-none focus:ring-2 focus:ring-[#0972d3]/30 ${
                      errors.email
                        ? "border-[#d91515]"
                        : "border-[#879596] dark:border-[#414d5c] focus:border-[#0972d3]"
                    }`}
                    {...register("email")}
                  />
                  {errors.email && (
                    <p className="mt-1 text-xs text-[#d91515]">{errors.email.message}</p>
                  )}
                </div>

                {/* Account name / Username */}
                <div>
                  <label
                    htmlFor="signup-username"
                    className="block text-[13px] font-bold text-[#16191f] dark:text-[#f2f3f3]"
                  >
                    AWS account name
                  </label>
                  <p className="text-[11px] text-[#545b64] dark:text-[#aab7b8] mt-0.5 mb-1.5">
                    Choose a username for your account. Letters, numbers, dots, underscores, and hyphens allowed.
                  </p>
                  <input
                    id="signup-username"
                    type="text"
                    autoComplete="username"
                    placeholder="e.g. cloud_architect"
                    className={`w-full h-9 px-3 text-[13px] rounded-[6px] border bg-white dark:bg-[#0f141a] focus:outline-none focus:ring-2 focus:ring-[#0972d3]/30 ${
                      errors.username
                        ? "border-[#d91515]"
                        : "border-[#879596] dark:border-[#414d5c] focus:border-[#0972d3]"
                    }`}
                    {...register("username")}
                  />
                  {errors.username && (
                    <p className="mt-1 text-xs text-[#d91515]">{errors.username.message}</p>
                  )}
                </div>

                {/* Password */}
                <div>
                  <label
                    htmlFor="signup-password"
                    className="block text-[13px] font-bold text-[#16191f] dark:text-[#f2f3f3] mb-1"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="signup-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder="At least 8 characters"
                      className={`w-full h-9 pl-3 pr-9 text-[13px] rounded-[6px] border bg-white dark:bg-[#0f141a] focus:outline-none focus:ring-2 focus:ring-[#0972d3]/30 ${
                        errors.password
                          ? "border-[#d91515]"
                          : "border-[#879596] dark:border-[#414d5c] focus:border-[#0972d3]"
                      }`}
                      {...register("password")}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-2.5 top-2.5 text-[#545b64] dark:text-[#aab7b8]"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {errors.password && (
                    <p className="mt-1 text-xs text-[#d91515]">{errors.password.message}</p>
                  )}

                  {passwordValue && (
                    <div className="mt-2 space-y-1.5 p-2.5 rounded-[6px] bg-[#fafafa] dark:bg-[#0f141a] border border-[#eaeded] dark:border-[#2a3644]">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-[#545b64] dark:text-[#aab7b8]">Password strength</span>
                        <span className="font-semibold">{strength.label}</span>
                      </div>
                      <div className="grid grid-cols-4 gap-1 h-1.5">
                        {[0, 1, 2, 3].map((idx) => (
                          <div
                            key={idx}
                            className={`rounded-full ${
                              idx < strength.score ? strength.color : "bg-[#d5dbdb] dark:bg-[#2a3644]"
                            }`}
                          />
                        ))}
                      </div>
                      <div className="grid grid-cols-2 gap-1 text-[11px] text-[#545b64] dark:text-[#aab7b8]">
                        <span className={strength.checks.length ? "text-[#037f0c] dark:text-[#4ade80] flex items-center gap-1" : "flex items-center gap-1"}>
                          <Check className="h-3 w-3" /> 8+ chars
                        </span>
                        <span className={strength.checks.mixedCase ? "text-[#037f0c] dark:text-[#4ade80] flex items-center gap-1" : "flex items-center gap-1"}>
                          <Check className="h-3 w-3" /> Upper &amp; lower
                        </span>
                        <span className={strength.checks.number ? "text-[#037f0c] dark:text-[#4ade80] flex items-center gap-1" : "flex items-center gap-1"}>
                          <Check className="h-3 w-3" /> Number
                        </span>
                        <span className={strength.checks.special ? "text-[#037f0c] dark:text-[#4ade80] flex items-center gap-1" : "flex items-center gap-1"}>
                          <Check className="h-3 w-3" /> Symbol
                        </span>
                      </div>
                    </div>
                  )}
                </div>

                {/* Confirm Password */}
                <div>
                  <label
                    htmlFor="signup-confirm-password"
                    className="block text-[13px] font-bold text-[#16191f] dark:text-[#f2f3f3] mb-1"
                  >
                    Confirm password
                  </label>
                  <input
                    id="signup-confirm-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Re-enter password"
                    className={`w-full h-9 px-3 text-[13px] rounded-[6px] border bg-white dark:bg-[#0f141a] focus:outline-none focus:ring-2 focus:ring-[#0972d3]/30 ${
                      errors.confirm_password
                        ? "border-[#d91515]"
                        : "border-[#879596] dark:border-[#414d5c] focus:border-[#0972d3]"
                    }`}
                    {...register("confirm_password")}
                  />
                  {errors.confirm_password && (
                    <p className="mt-1 text-xs text-[#d91515]">{errors.confirm_password.message}</p>
                  )}
                </div>

                <label className="flex items-center gap-2 text-xs text-[#16191f] dark:text-[#d5dbdb] cursor-pointer">
                  <input
                    type="checkbox"
                    className="rounded border-[#879596] text-[#0972d3] focus:ring-[#0972d3]"
                    {...register("remember_me")}
                  />
                  <span>Keep me signed in after account creation</span>
                </label>

                <Button
                  type="submit"
                  isLoading={isSubmitting}
                  className="w-full h-9 rounded-full !bg-[#ff9900] hover:!bg-[#ec7211] !text-[#16191f] !font-bold border-0"
                >
                  Create account &amp; continue
                </Button>

                <div className="relative flex items-center py-0.5">
                  <div className="flex-grow border-t border-[#eaeded] dark:border-[#2a3644]" />
                  <span className="shrink mx-3 text-[11px] font-bold uppercase tracking-wider text-[#16191f] dark:text-[#aab7b8]">
                    OR
                  </span>
                  <div className="flex-grow border-t border-[#eaeded] dark:border-[#2a3644]" />
                </div>

                <Link
                  href="/login"
                  className="w-full h-9 rounded-full border border-[#0972d3] text-[#0972d3] dark:border-[#539fe5] dark:text-[#539fe5] text-[13px] font-bold flex items-center justify-center hover:bg-[#f2f8fd] dark:hover:bg-[#13293e] transition-colors"
                >
                  Sign in to an existing AWS account
                </Link>

                <p className="text-[11px] text-center text-[#545b64] dark:text-[#aab7b8] pt-1">
                  This site uses essential cookies. See our{" "}
                  <button
                    type="button"
                    onClick={() => setNoticeModal("cookie")}
                    className="text-[#0972d3] dark:text-[#539fe5] underline"
                  >
                    Cookie Notice
                  </button>{" "}
                  for more information.
                </p>
              </form>
            </div>
          </div>
        </div>
      </main>

      <footer className="relative z-10 py-4 px-4 text-center text-[11px] text-[#545b64] dark:text-[#aab7b8] border-t border-[#eaeded] dark:border-[#1f2935] bg-white/80 dark:bg-[#0f141a]/80">
        © 2026, Amazon Web Services, Inc. or its affiliates. All rights reserved.
      </footer>

      <Modal
        isOpen={compareOpen}
        onClose={() => setCompareOpen(false)}
        title="Compare Root user and IAM user access"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-3 text-xs text-[#545b64] dark:text-[#aab7b8]">
          <div className="p-3 rounded-[4px] border border-[#eaeded] dark:border-[#2a3644]">
            <p className="font-semibold text-[#16191f] dark:text-white">Root user</p>
            <p className="mt-1">Primary account owner created during sign-up. Shows as &quot;root&quot; under your console identity badge.</p>
          </div>
          <div className="p-3 rounded-[4px] border border-[#eaeded] dark:border-[#2a3644]">
            <p className="font-semibold text-[#16191f] dark:text-white">IAM user</p>
            <p className="mt-1">Scoped account identity for daily Route 53 DNS tasks. Shows as &quot;IAM user&quot; in the console navigation bar.</p>
          </div>
          <div className="flex justify-end pt-2">
            <Button onClick={() => setCompareOpen(false)}>Close</Button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={noticeModal !== null}
        onClose={() => setNoticeModal(null)}
        title={noticeModal === "privacy" ? "Privacy Notice" : "Cookie Notice"}
        maxWidthClass="max-w-md"
      >
        <div className="space-y-3 text-xs text-[#545b64] dark:text-[#aab7b8]">
          <p>
            {noticeModal === "privacy"
              ? "Your email address, username, user type (Root or IAM), and Hosted Zones are stored in SQLite with Argon2 password hashing and HTTP-only JWT session cookies."
              : "Essential HTTP-only session cookies maintain your authenticated state across reloads without exposing secrets to JavaScript."}
          </p>
          <div className="flex justify-end">
            <Button onClick={() => setNoticeModal(null)}>Got it</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
