"use client";

import * as React from "react";
import { AnimatePresence, MotionConfig, motion, useAnimationControls, useReducedMotion } from "framer-motion";
import { ArrowBigUp, ArrowRight, Building2, Check, CircleAlert, Eye, EyeOff, KeyRound, Loader2, UserRound, type LucideIcon } from "lucide-react";
import { login } from "@/actions/auth";
import { ThemeToggle } from "@/components/ThemeToggle";
import { AuthBrandPanel, AuthMobileHero } from "@/components/auth/AuthBrand";
import { cn } from "@/components/crm/ui";

const EASE = [0.22, 1, 0.36, 1] as const;

type ErrorField = "username" | "password" | "both";

function AuthField({
  id,
  label,
  icon: Icon,
  invalid,
  trailing,
  inputRef,
  className,
  ...inputProps
}: React.InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  icon: LucideIcon;
  invalid?: boolean;
  trailing?: React.ReactNode;
  inputRef?: React.Ref<HTMLInputElement>;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="pl-1 text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500 dark:text-slate-400">
        {label}
      </label>
      <div
        className={cn(
          "group relative flex items-center rounded-2xl bg-white ring-1 ring-inset transition-[box-shadow,background-color] duration-200 dark:bg-[#0F172A]",
          invalid
            ? "ring-rose-300 shadow-[0_0_0_4px_rgba(244,63,94,0.12)] dark:ring-rose-500/50"
            : "ring-slate-200 hover:ring-slate-300 focus-within:ring-2 focus-within:ring-blue-500 focus-within:shadow-[0_0_0_4px_rgba(59,130,246,0.15)] dark:ring-white/10 dark:hover:ring-white/20 dark:focus-within:ring-blue-400"
        )}
      >
        <Icon
          aria-hidden
          className={cn(
            "pointer-events-none absolute left-4 h-[18px] w-[18px] transition-colors",
            invalid ? "text-rose-400" : "text-slate-400 group-focus-within:text-blue-500 dark:text-slate-500 dark:group-focus-within:text-blue-400"
          )}
        />
        <input
          id={id}
          ref={inputRef}
          aria-invalid={invalid || undefined}
          className={cn(
            "h-14 w-full rounded-2xl bg-transparent pl-11 text-base font-medium text-slate-900 outline-none placeholder:font-normal placeholder:text-slate-400 lg:h-12 lg:text-[15px] dark:text-white dark:placeholder:text-slate-500",
            "autofill:shadow-[inset_0_0_0_1000px_#fff] autofill:[-webkit-text-fill-color:#0f172a] dark:autofill:shadow-[inset_0_0_0_1000px_#0F172A] dark:autofill:[-webkit-text-fill-color:#fff]",
            trailing ? "pr-14" : "pr-4",
            className
          )}
          {...inputProps}
        />
        {trailing}
      </div>
    </div>
  );
}

function WorkspaceHint() {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-white/80 px-3.5 py-3 ring-1 ring-slate-200/70 dark:bg-white/[0.03] dark:ring-white/[0.07]">
      <div className="flex shrink-0 -space-x-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-emerald-400 to-teal-500 text-white ring-2 ring-white dark:ring-[#0B1120]">
          <UserRound className="h-4 w-4" />
        </span>
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-violet-500 text-white ring-2 ring-white dark:ring-[#0B1120]">
          <Building2 className="h-4 w-4" />
        </span>
      </div>
      <p className="text-[12.5px] leading-snug text-slate-500 dark:text-slate-400">
        <span className="font-bold text-slate-700 dark:text-slate-200">Personal</span> and{" "}
        <span className="font-bold text-slate-700 dark:text-slate-200">Business</span> accounts both sign in here — we&rsquo;ll open the right
        workspace for you.
      </p>
    </div>
  );
}

export default function LoginPage() {
  const [error, setError] = React.useState<string | null>(null);
  const [errorField, setErrorField] = React.useState<ErrorField | null>(null);
  const [isPending, startTransition] = React.useTransition();
  const [success, setSuccess] = React.useState(false);
  const [showPassword, setShowPassword] = React.useState(false);
  const [capsLock, setCapsLock] = React.useState(false);
  const usernameRef = React.useRef<HTMLInputElement>(null);
  const passwordRef = React.useRef<HTMLInputElement>(null);
  const shake = useAnimationControls();
  const reduceMotion = useReducedMotion();

  const busy = isPending || success;

  const fail = (message: string, field: ErrorField = "both") => {
    setError(message);
    setErrorField(field);
    if (!reduceMotion) void shake.start({ x: [0, -12, 11, -8, 6, -3, 0], transition: { duration: 0.45, ease: "easeInOut" } });
    const target = field === "username" ? usernameRef.current : passwordRef.current;
    target?.focus();
    target?.select();
  };

  const succeed = () => {
    setSuccess(true);
    // Full page load on purpose: the server picks the workspace from the fresh auth cookie.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = "/";
  };

  const clearError = () => {
    if (error) {
      setError(null);
      setErrorField(null);
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    setError(null);
    setErrorField(null);

    const formData = new FormData(e.currentTarget);
    const username = (formData.get("username") as string) || "";
    const password = (formData.get("password") as string) || "";

    if (!username.trim()) return fail("Enter your username.", "username");
    if (!password) return fail("Enter your password.", "password");

    startTransition(async () => {
      try {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username, password }),
        });

        const data = await res.json().catch(() => ({}));

        if (!res.ok || !data.success) {
          fail(data.error || "Invalid username or password");
        } else {
          succeed();
        }
      } catch {
        // Fallback to Server Action if direct API fetch fails
        try {
          const result = await login(formData);
          if (result?.error) {
            fail(result.error);
          } else if (result?.success) {
            succeed();
          }
        } catch {
          fail("Network connection error. Please try again.");
        }
      }
    });
  };

  // Enter in the username field moves on to the password (submits once both are filled).
  const onUsernameKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !passwordRef.current?.value) {
      e.preventDefault();
      passwordRef.current?.focus();
    }
  };

  const trackCapsLock = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (typeof e.getModifierState === "function") setCapsLock(e.getModifierState("CapsLock"));
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-dvh bg-[var(--app-bg)] font-sans text-slate-900 selection:bg-blue-500/25 lg:grid lg:h-dvh lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:overflow-hidden dark:text-slate-100">
        <AuthBrandPanel />

        <main className="relative flex min-h-dvh flex-col lg:h-full lg:min-h-0 lg:overflow-y-auto">
          {/* Subtle canvas decoration (desktop form side) */}
          <div aria-hidden className="pointer-events-none absolute inset-0 hidden overflow-hidden lg:block">
            <div className="absolute inset-0 app-dot-grid [mask-image:radial-gradient(ellipse_at_top_right,black_10%,transparent_60%)]" />
            <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-gradient-to-br from-blue-400/20 to-indigo-400/10 blur-3xl animate-float-slow dark:from-blue-500/10 dark:to-indigo-500/5" />
          </div>

          <div className="absolute right-4 top-[calc(var(--safe-top)+12px)] z-30 lg:right-6 lg:top-6">
            <ThemeToggle />
          </div>

          <AuthMobileHero />

          <div className="relative z-10 -mt-8 flex flex-1 flex-col rounded-t-[28px] bg-[var(--app-bg)] px-5 pt-7 shadow-[0_-16px_40px_-24px_rgba(15,23,42,0.45)] sm:px-8 lg:mt-0 lg:justify-center lg:rounded-none lg:bg-transparent lg:px-12 lg:py-12 lg:shadow-none xl:px-20">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, ease: EASE }}
              className="mx-auto flex w-full max-w-[400px] flex-1 flex-col lg:flex-none"
            >
              <header>
                <p className="hidden text-[12px] font-bold uppercase tracking-[0.16em] text-blue-600 lg:block dark:text-blue-400">Sign in</p>
                <h1 className="text-[26px] font-extrabold leading-tight tracking-tight text-slate-900 lg:mt-2 lg:text-[32px] dark:text-white">Welcome back</h1>
                <p className="mt-1.5 text-[14px] text-slate-500 dark:text-slate-400">Sign in to continue to your workspace.</p>
              </header>

              <div className="mt-5">
                <WorkspaceHint />
              </div>

              <motion.form
                animate={shake}
                noValidate
                onSubmit={handleSubmit}
                aria-busy={isPending}
                className="mt-6 flex flex-1 flex-col gap-4 lg:flex-none"
              >
                <AuthField
                  id="username"
                  name="username"
                  label="Username"
                  icon={UserRound}
                  inputRef={usernameRef}
                  type="text"
                  autoComplete="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="next"
                  autoFocus
                  required
                  placeholder="Enter your username"
                  readOnly={busy}
                  invalid={errorField === "username" || errorField === "both"}
                  onChange={clearError}
                  onKeyDown={onUsernameKeyDown}
                />

                <div className="flex flex-col gap-1.5">
                  <AuthField
                    id="password"
                    name="password"
                    label="Password"
                    icon={KeyRound}
                    inputRef={passwordRef}
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    enterKeyHint="go"
                    required
                    placeholder="••••••••"
                    readOnly={busy}
                    invalid={errorField === "password" || errorField === "both"}
                    onChange={clearError}
                    onKeyDown={trackCapsLock}
                    onKeyUp={trackCapsLock}
                    onBlur={() => setCapsLock(false)}
                    trailing={
                      <button
                        type="button"
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        aria-pressed={showPassword}
                        className="absolute right-2 flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50 dark:hover:bg-white/10 dark:hover:text-slate-200 cursor-pointer"
                      >
                        <AnimatePresence mode="wait" initial={false}>
                          <motion.span
                            key={showPassword ? "hide" : "show"}
                            initial={{ opacity: 0, scale: 0.7 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.7 }}
                            transition={{ duration: 0.14 }}
                          >
                            {showPassword ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
                          </motion.span>
                        </AnimatePresence>
                      </button>
                    }
                  />
                  <AnimatePresence initial={false}>
                    {capsLock && (
                      <motion.p
                        key="caps"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="flex items-center gap-1.5 overflow-hidden pl-1 text-[12px] font-semibold text-amber-600 dark:text-amber-400"
                      >
                        <ArrowBigUp className="h-3.5 w-3.5" /> Caps Lock is on
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>

                <AnimatePresence initial={false}>
                  {error && (
                    <motion.div
                      key="error"
                      role="alert"
                      initial={{ opacity: 0, height: 0, y: -6 }}
                      animate={{ opacity: 1, height: "auto", y: 0 }}
                      exit={{ opacity: 0, height: 0, y: -6 }}
                      transition={{ duration: 0.25, ease: EASE }}
                      className="overflow-hidden"
                    >
                      <div className="flex items-start gap-2.5 rounded-2xl bg-rose-50 px-3.5 py-3 text-[13px] font-semibold text-rose-600 ring-1 ring-rose-200/80 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-500/20">
                        <CircleAlert className="mt-px h-4 w-4 shrink-0" />
                        <span>{error}</span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Sticky on phones so the primary action is always in reach */}
                <div className="sticky bottom-0 z-10 -mx-5 mt-auto bg-gradient-to-t from-[var(--app-bg)] from-70% to-transparent px-5 pt-4 pb-[calc(16px+var(--safe-bottom))] sm:-mx-8 sm:px-8 lg:static lg:mx-0 lg:mt-2 lg:bg-none lg:px-0 lg:pt-0 lg:pb-0">
                  <button
                    type="submit"
                    disabled={busy}
                    className={cn(
                      "group relative flex h-14 w-full items-center justify-center overflow-hidden rounded-2xl text-[15px] font-bold text-white ring-1 ring-inset ring-white/15 transition-[transform,filter,box-shadow] duration-200 lg:h-12 cursor-pointer",
                      "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-blue-500/30 active:scale-[0.985] disabled:cursor-not-allowed",
                      success
                        ? "bg-gradient-to-r from-emerald-500 to-teal-500 shadow-[0_14px_30px_-12px_rgba(16,185,129,0.8)]"
                        : "bg-gradient-to-r from-blue-600 to-indigo-600 shadow-[0_14px_30px_-12px_rgba(37,99,235,0.85)] hover:brightness-110 hover:shadow-[0_18px_36px_-12px_rgba(37,99,235,0.9)]"
                    )}
                  >
                    <span
                      aria-hidden
                      className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-700 group-hover:translate-x-full"
                    />
                    <AnimatePresence mode="wait" initial={false}>
                      {success ? (
                        <motion.span key="ok" className="relative flex items-center gap-2" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}>
                          <Check className="h-5 w-5" strokeWidth={3} /> Welcome back
                        </motion.span>
                      ) : isPending ? (
                        <motion.span key="busy" className="relative flex items-center gap-2" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
                          <Loader2 className="h-5 w-5 animate-spin" /> Signing in…
                        </motion.span>
                      ) : (
                        <motion.span key="idle" className="relative flex items-center gap-2" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
                          Sign in <ArrowRight className="h-[18px] w-[18px] transition-transform duration-200 group-hover:translate-x-0.5" />
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </button>
                </div>
              </motion.form>

              <p className="mt-6 pb-4 text-center text-[11.5px] font-medium text-slate-400 lg:mt-10 lg:pb-0 dark:text-slate-500">
                Protected by secure authentication · Developed by <span className="font-semibold text-blue-500 dark:text-blue-400">Sharry</span>
              </p>
            </motion.div>
          </div>
        </main>
      </div>
    </MotionConfig>
  );
}
