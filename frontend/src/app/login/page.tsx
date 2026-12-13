"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  HelpCircle,
  Moon,
  Sun,
} from "lucide-react";
import { AwsAuthBackdrop } from "@/components/common/AwsAuthBackdrop";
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

  const [step, setStep] = useState<"identifier" | "password">("identifier");
  const [showPassword, setShowPassword] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [showUserTypeHelp, setShowUserTypeHelp] = useState(false);
  const [legalModal, setLegalModal] = useState<"agreement" | "privacy" | "cookie" | null>(null);

  const [isForgotOpen, setIsForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotResult, setForgotResult] = useState<{ message: string; simulated_notice: string } | null>(null);
  const [forgotLoading, setForgotLoading] = useState(false);

  const {
    register,
    watch,
    setValue,
    trigger,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      identifier: "",
      password: "",
      user_type: "root",
      remember_me: false,
    },
  });

  const userType = watch("user_type") || "root";
  const identifierValue = watch("identifier") || "";

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace("/dashboard");
    }
  }, [isAuthenticated, isLoading, router]);

  const handleNextStep = async () => {
    setAuthError(null);
    const valid = await trigger("identifier");
    if (valid) {
      setStep("password");
    }
  };

  const onSubmit = async (values: LoginFormValues) => {
    setAuthError(null);
    try {
      const user = await login({
        identifier: values.identifier.trim(),
        password: values.password,
        user_type: values.user_type,
        remember_me: values.remember_me,
      });
      showToast({
        title: "Signed in",
        message: `Signed in as ${user.username} (${user.user_type === "iam" ? "IAM user" : "Root user"})`,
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
      showToast({ title: "Recovery workflow checked", message: res.message, variant: "info" });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Enter a valid email address";
      showToast({ title: "Validation error", message: msg, variant: "error" });
    } finally {
      setForgotLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col bg-[#fcfbf9] dark:bg-[#0b1016] text-[#16191f] dark:text-[#f2f3f3]">
      <AwsAuthBackdrop variant="signin" />

      {/* Top centered AWS logo + quiet utility controls */}
      <header className="relative z-10 w-full max-w-[1160px] mx-auto px-4 sm:px-8 pt-6 pb-4 flex items-center justify-between">
        <Link
          href="/"
          className="text-xs font-medium text-[#545b64] dark:text-[#aab7b8] hover:text-[#0972d3] dark:hover:text-[#539fe5]"
        >
          Route 53 Overview
        </Link>

        <Link href="/" aria-label="AWS Route 53 Home" className="inline-flex items-center">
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

      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-6">
        <div className="w-full max-w-[940px] grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
          {/* Sign In card matching signin.aws.amazon.com */}
          <div className="lg:col-span-5 mx-auto w-full max-w-[400px] lg:max-w-none bg-white dark:bg-[#161d26] border border-[#d5dbdb] dark:border-[#2a3644] rounded-[16px] p-6 sm:p-7 shadow-[0_2px_10px_rgba(0,0,0,0.04)]">
            <h1 className="text-[22px] font-bold tracking-tight text-[#16191f] dark:text-white">
              Sign In
            </h1>
            <p className="text-[13px] text-[#545b64] dark:text-[#aab7b8] mt-1">
              Access your AWS account by user type.
            </p>

            {isExpired && !authError && (
              <div className="mt-4 p-2.5 bg-[#fffaf0] dark:bg-[#2a2110] border border-[#8d6605]/40 rounded-[6px] flex items-start gap-2 text-xs text-[#8d6605] dark:text-[#ffbd4a]">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>Your session expired or was signed out. Please sign in again.</span>
              </div>
            )}

            {authError && (
              <div className="mt-4 p-2.5 bg-[#fdf3f1] dark:bg-[#2a1212] border border-[#d91515]/40 rounded-[6px] flex items-start gap-2 text-xs text-[#d91515] dark:text-[#ff6b6b]">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{authError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
              {/* User type selector */}
              <div>
                <div className="flex items-center gap-1.5 mb-2">
                  <span className="text-[13px] font-semibold text-[#16191f] dark:text-[#f2f3f3]">
                    User type
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowUserTypeHelp(true)}
                    className="text-[13px] text-[#16191f] dark:text-[#d5dbdb] underline decoration-dotted underline-offset-4 hover:text-[#0972d3]"
                  >
                    (not sure?)
                  </button>
                </div>

                <div className="space-y-2.5">
                  <label
                    className={`flex items-start gap-3 p-3 rounded-[8px] border cursor-pointer transition-colors ${
                      userType === "root"
                        ? "border-[#0972d3] bg-[#f2f8fd] dark:bg-[#0d2236] ring-1 ring-[#0972d3]"
                        : "border-[#aab7b8] dark:border-[#3c4a5a] hover:bg-[#fafafa] dark:hover:bg-[#1f2935]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="user_type_radio"
                      checked={userType === "root"}
                      onChange={() => setValue("user_type", "root")}
                      className="mt-0.5 h-4 w-4 accent-[#0972d3]"
                    />
                    <div className="text-xs leading-relaxed">
                      <p className="font-semibold text-[#16191f] dark:text-white text-[13px]">
                        Root user
                      </p>
                      <p className="text-[#545b64] dark:text-[#aab7b8] mt-0.5">
                        Account owner that performs tasks requiring unrestricted access.
                      </p>
                    </div>
                  </label>

                  <label
                    className={`flex items-start gap-3 p-3 rounded-[8px] border cursor-pointer transition-colors ${
                      userType === "iam"
                        ? "border-[#0972d3] bg-[#f2f8fd] dark:bg-[#0d2236] ring-1 ring-[#0972d3]"
                        : "border-[#aab7b8] dark:border-[#3c4a5a] hover:bg-[#fafafa] dark:hover:bg-[#1f2935]"
                    }`}
                  >
                    <input
                      type="radio"
                      name="user_type_radio"
                      checked={userType === "iam"}
                      onChange={() => setValue("user_type", "iam")}
                      className="mt-0.5 h-4 w-4 accent-[#0972d3]"
                    />
                    <div className="text-xs leading-relaxed">
                      <p className="font-semibold text-[#16191f] dark:text-white text-[13px]">
                        IAM user
                      </p>
                      <p className="text-[#545b64] dark:text-[#aab7b8] mt-0.5">
                        User within an account that performs daily tasks.
                      </p>
                    </div>
                  </label>
                </div>
              </div>

              {/* Identifier step or summary + Password step */}
              {step === "identifier" ? (
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="login-identifier"
                      className="block text-[13px] font-bold text-[#16191f] dark:text-[#f2f3f3] mb-1.5"
                    >
                      {userType === "root" ? "Email address" : "IAM username or email address"}
                    </label>
                    <input
                      id="login-identifier"
                      type="text"
                      autoComplete="username"
                      placeholder={userType === "root" ? "username@example.com" : "iam-operator"}
                      className={`w-full h-9 px-3 text-[13px] rounded-[6px] border bg-white dark:bg-[#0f141a] focus:outline-none focus:ring-2 focus:ring-[#0972d3]/30 ${
                        errors.identifier
                          ? "border-[#d91515]"
                          : "border-[#879596] dark:border-[#414d5c] focus:border-[#0972d3]"
                      }`}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          void handleNextStep();
                        }
                      }}
                      {...register("identifier")}
                    />
                    {errors.identifier && (
                      <p className="mt-1 text-xs text-[#d91515]">{errors.identifier.message}</p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleNextStep()}
                    className="w-full h-9 rounded-full bg-[#ff9900] hover:bg-[#ec7211] text-[#16191f] text-[13px] font-bold transition-colors"
                  >
                    Next
                  </button>
                </div>
              ) : (
                <div className="space-y-3.5 pt-1 border-t border-[#eaeded] dark:border-[#2a3644]">
                  <div className="flex items-center justify-between text-xs bg-[#f7f8fa] dark:bg-[#0f141a] px-3 py-2 rounded-[6px] border border-[#eaeded] dark:border-[#2a3644]">
                    <div className="min-w-0">
                      <span className="text-[#545b64] dark:text-[#aab7b8] block text-[11px]">
                        {userType === "root" ? "Root user" : "IAM user"}
                      </span>
                      <span className="font-semibold text-[#16191f] dark:text-white truncate block">
                        {identifierValue}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setStep("identifier")}
                      className="text-[#0972d3] dark:text-[#539fe5] font-semibold hover:underline shrink-0 ml-2"
                    >
                      Change
                    </button>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label
                        htmlFor="login-password"
                        className="text-[13px] font-bold text-[#16191f] dark:text-[#f2f3f3]"
                      >
                        Password
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setForgotEmail(identifierValue.includes("@") ? identifierValue : "");
                          setForgotResult(null);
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
                        autoFocus
                        placeholder="Enter password"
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
                        className="absolute right-2.5 top-2.5 text-[#545b64] dark:text-[#aab7b8] hover:text-[#16191f] dark:hover:text-white"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {errors.password && (
                      <p className="mt-1 text-xs text-[#d91515]">{errors.password.message}</p>
                    )}
                  </div>

                  <label className="flex items-center gap-2 text-xs text-[#16191f] dark:text-[#d5dbdb] cursor-pointer">
                    <input
                      type="checkbox"
                      className="rounded border-[#879596] text-[#0972d3] focus:ring-[#0972d3]"
                      {...register("remember_me")}
                    />
                    <span>Keep me signed in for 7 days</span>
                  </label>

                  <Button
                    type="submit"
                    isLoading={isSubmitting}
                    className="w-full h-9 rounded-full !bg-[#ff9900] hover:!bg-[#ec7211] !text-[#16191f] !font-bold border-0"
                  >
                    Sign in
                  </Button>
                </div>
              )}

              {/* OR divider */}
              <div className="relative flex items-center py-1">
                <div className="flex-grow border-t border-[#eaeded] dark:border-[#2a3644]" />
                <span className="shrink mx-3 text-[11px] font-bold uppercase tracking-wider text-[#16191f] dark:text-[#aab7b8]">
                  OR
                </span>
                <div className="flex-grow border-t border-[#eaeded] dark:border-[#2a3644]" />
              </div>

              <Link
                href="/signup"
                className="w-full h-9 rounded-full border border-[#0972d3] text-[#0972d3] dark:border-[#539fe5] dark:text-[#539fe5] text-[13px] font-bold flex items-center justify-center hover:bg-[#f2f8fd] dark:hover:bg-[#13293e] transition-colors"
              >
                New to AWS? Sign up
              </Link>
            </form>
          </div>

          {/* Right black AWS announcement card (matches desktop Sign In screenshot) */}
          <div className="hidden lg:flex lg:col-span-7 bg-[#000000] text-white min-h-[372px] p-9 flex-col justify-between relative overflow-hidden border border-[#1c232d]">
            <div className="relative z-10 max-w-[440px]">
              <h2 className="text-[28px] leading-[1.2] font-bold tracking-tight">
                Scalable cloud DNS for applications at scale
              </h2>
              <p className="text-[14px] text-[#d5dbdb] mt-3 leading-relaxed">
                Amazon Route 53 Console provides unified Hosted Zone lifecycle management, BIND zone import/export, and nine DNS record types.
              </p>
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 mt-6 text-[14px] font-semibold text-white hover:text-[#ff9900] transition-colors"
              >
                Explore Route 53 Overview
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            {/* Geometric square motifs bottom-right matching reference visual */}
            <div aria-hidden="true" className="relative z-10 flex items-end justify-end gap-3 pt-8">
              <div className="w-10 h-10 bg-[#5b8cff] flex items-center justify-center">
                <div className="w-5 h-5 border-r-4 border-t-4 border-black rounded-tr-full" />
              </div>
              <div className="w-16 h-16 bg-[#596839] grid grid-cols-2 grid-rows-2 gap-1.5 p-2.5">
                <span className="border-r-2 border-b-2 border-black rounded-br-full" />
                <span className="border-l-2 border-b-2 border-black rounded-bl-full" />
                <span className="border-r-2 border-t-2 border-black rounded-tr-full" />
                <span className="border-l-2 border-t-2 border-black rounded-tl-full" />
              </div>
              <div className="w-28 h-28 bg-[#ff6600] grid grid-cols-2 grid-rows-2 gap-2.5 p-4">
                <span className="border-r-[6px] border-b-[6px] border-black rounded-br-full" />
                <span className="border-l-[6px] border-b-[6px] border-black rounded-bl-full" />
                <span className="border-r-[6px] border-t-[6px] border-black rounded-tr-full" />
                <span className="border-l-[6px] border-t-[6px] border-black rounded-tl-full" />
              </div>
            </div>
          </div>
        </div>

        {/* AWS agreement text beneath Sign In */}
        <div className="w-full max-w-[940px] mt-5 grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-5 mx-auto w-full max-w-[400px] lg:max-w-none text-center text-[11px] leading-relaxed text-[#545b64] dark:text-[#aab7b8] px-2">
            By continuing, you agree to{" "}
            <button
              type="button"
              onClick={() => setLegalModal("agreement")}
              className="text-[#0972d3] dark:text-[#539fe5] underline hover:opacity-80"
            >
              AWS Customer Agreement
            </button>{" "}
            or other agreement for AWS services, and the{" "}
            <button
              type="button"
              onClick={() => setLegalModal("privacy")}
              className="text-[#0972d3] dark:text-[#539fe5] underline hover:opacity-80"
            >
              Privacy Notice
            </button>
            . This site uses essential cookies. See our{" "}
            <button
              type="button"
              onClick={() => setLegalModal("cookie")}
              className="text-[#0972d3] dark:text-[#539fe5] underline hover:opacity-80"
            >
              Cookie Notice
            </button>{" "}
            for more information.
          </div>
        </div>
      </main>

      <footer className="relative z-10 py-4 px-4 text-center text-[11px] text-[#545b64] dark:text-[#aab7b8] border-t border-[#eaeded] dark:border-[#1f2935] bg-white/70 dark:bg-[#0f141a]/80">
        © 2026, Amazon Web Services, Inc. or its affiliates. All rights reserved. Route 53 Console Application.
      </footer>

      {/* User type help modal */}
      <Modal
        isOpen={showUserTypeHelp}
        onClose={() => setShowUserTypeHelp(false)}
        title="Root user vs. IAM user"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-3 text-xs text-[#545b64] dark:text-[#aab7b8] leading-relaxed">
          <div className="p-3 rounded-[4px] border border-[#eaeded] dark:border-[#2a3644] bg-[#fafafa] dark:bg-[#0f141a]">
            <p className="font-semibold text-[#16191f] dark:text-white flex items-center gap-1.5">
              <HelpCircle className="h-3.5 w-3.5 text-[#0972d3]" />
              Root user
            </p>
            <p className="mt-1">
              Sign in as Root user when signing in with the primary account email and unrestricted account ownership.
            </p>
          </div>
          <div className="p-3 rounded-[4px] border border-[#eaeded] dark:border-[#2a3644] bg-[#fafafa] dark:bg-[#0f141a]">
            <p className="font-semibold text-[#16191f] dark:text-white flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#037f0c]" />
              IAM user
            </p>
            <p className="mt-1">
              Sign in as IAM user if you registered or were seeded as an operational IAM identity (`user_type: iam`).
            </p>
          </div>
          <div className="text-[11px] pt-1">
            Need a demo credential set? Run <code className="font-mono">python scripts/seed.py</code> in the backend or refer to the project README.
          </div>
          <div className="flex justify-end pt-2">
            <Button onClick={() => setShowUserTypeHelp(false)}>Close</Button>
          </div>
        </div>
      </Modal>

      {/* Forgot password modal */}
      <Modal
        isOpen={isForgotOpen}
        onClose={() => setIsForgotOpen(false)}
        title="Password recovery"
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleForgotSubmit} className="space-y-4">
          <p className="text-xs text-[#545b64] dark:text-[#aab7b8]">
            Enter the email address associated with your Route 53 Console account to trigger recovery verification.
          </p>
          <Input
            label="Email address"
            type="email"
            required
            placeholder="name@example.com"
            value={forgotEmail}
            onChange={(e) => setForgotEmail(e.target.value)}
          />
          {forgotResult && (
            <div className="p-3 bg-[#f2f8fd] dark:bg-[#112438] border border-[#0972d3]/40 rounded-[4px] text-xs space-y-1">
              <div className="flex items-center gap-1.5 font-semibold text-[#0972d3] dark:text-[#539fe5]">
                <CheckCircle2 className="h-4 w-4" />
                <span>{forgotResult.message}</span>
              </div>
              <p className="text-[#545b64] dark:text-[#aab7b8]">{forgotResult.simulated_notice}</p>
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setIsForgotOpen(false)}>
              Close
            </Button>
            <Button type="submit" isLoading={forgotLoading}>
              Request reset
            </Button>
          </div>
        </form>
      </Modal>

      {/* Agreement / Privacy / Cookie notices modal */}
      <Modal
        isOpen={legalModal !== null}
        onClose={() => setLegalModal(null)}
        title={
          legalModal === "agreement"
            ? "Account Usage Terms"
            : legalModal === "privacy"
            ? "Privacy Notice"
            : "Essential Cookie Notice"
        }
        maxWidthClass="max-w-md"
      >
        <div className="space-y-3 text-xs text-[#545b64] dark:text-[#aab7b8] leading-relaxed">
          {legalModal === "cookie" && (
            <p>
              This application uses a single HTTP-only authentication cookie (`route53_session`) and local browser UI preferences (dark mode and CloudShell display settings) to keep your session secure.
            </p>
          )}
          {legalModal === "privacy" && (
            <p>
              Registered accounts, hosted zones, and DNS records are isolated per user inside your local or hosted SQLite database. Passwords are hashed using Argon2.
            </p>
          )}
          {legalModal === "agreement" && (
            <p>
              This application provides full Hosted Zone and DNS record lifecycle management persisted in SQLite for engineering evaluation without external DNS propagation or AWS billing.
            </p>
          )}
          <div className="flex justify-end pt-2">
            <Button onClick={() => setLegalModal(null)}>Got it</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#fcfbf9] dark:bg-[#0b1016]">
          <LoadingState label="Loading Sign In console..." />
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
