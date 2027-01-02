"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type InputHTMLAttributes } from "react";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import Logo from "./Logo";
import { api } from "@/lib/client-api";

const MIN_PASSWORD_LENGTH = 10;

const inputClass = "h-12 w-full rounded-xl border border-[#242d44] bg-[#0d121a] px-4 text-base text-slate-100 placeholder:text-[#6b7892] outline-none focus:border-mint focus:ring-1 focus:ring-mint";

type FieldProps = InputHTMLAttributes<HTMLInputElement> & { label: string; id: string; hint?: string };

function Field({ label, id, hint, type, ...props }: FieldProps) {
  const [visible, setVisible] = useState(false);
  const isPassword = type === "password";

  return (
    <div className="mb-5">
      <div className="mb-2 flex items-center justify-between">
        <label htmlFor={id} className="text-sm font-semibold text-white">{label}</label>
        {hint && <span className="text-xs text-slate-400">{hint}</span>}
      </div>
      <div className="relative">
        <input id={id} name={id} type={isPassword && visible ? "text" : type} className={`${inputClass} ${isPassword ? "pr-12" : ""}`} {...props} />
        {isPassword && (
          <button type="button" onClick={() => setVisible((value) => !value)} aria-pressed={visible} aria-label={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`} className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl text-slate-400 hover:text-mint">
            {visible ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
          </button>
        )}
      </div>
    </div>
  );
}

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const router = useRouter();
  const isRegister = mode === "register";
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  /** Returns a message for the first problem in the form, or null when it is fine. */
  function findProblem(): string | null {
    if (isRegister && !name.trim()) return "Enter your full name.";
    if (!email.trim()) return "Enter your email address.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Enter a valid email address.";
    if (!password) return "Enter your password.";
    if (isRegister && password.length < MIN_PASSWORD_LENGTH) return `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`;
    if (isRegister && password !== confirm) return "The two passwords do not match.";
    return null;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const problem = findProblem();
    setError(problem);
    if (problem) return;

    setBusy(true);
    try {
      const body = isRegister ? { name, email, password } : { email, password };
      await api(`/api/auth/${mode}`, { method: "POST", body: JSON.stringify(body) });
      router.push("/projects");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
      setBusy(false);
    }
  }

  /** Updates a field and clears the old error message. */
  const edit = (setValue: (value: string) => void) => (event: { target: { value: string } }) => {
    setValue(event.target.value);
    setError(null);
  };

  const submitLabel = isRegister
    ? (busy ? "Creating account…" : "Create account")
    : (busy ? "Signing in…" : "Sign in");

  return (
    <div className="flex min-h-screen flex-col bg-gradient-to-b from-[#0b101c] via-ink to-[#0b101c]">
      <header className="border-b border-[#242d44] bg-[#0d121a]">
        <div className="mx-auto flex h-[72px] max-w-[1200px] items-center px-6">
          <Link href="/" aria-label="TaskNest home"><Logo /></Link>
        </div>
      </header>

      <main className="flex flex-1 items-center justify-center px-5 py-12">
        <section className="w-full max-w-[480px] rounded-2xl border border-[#242d44] bg-[#161d2e] p-6 sm:p-10">
          <p className="mb-3 font-head text-xs font-bold uppercase tracking-[0.12em] text-mint">{isRegister ? "Get started" : "Welcome back"}</p>
          <h1 className="text-3xl font-extrabold text-white">{isRegister ? "Create your account" : "Sign in to your workspace"}</h1>
          <p className="mt-3 text-slate-400">
            {isRegister ? "Set up your account and start working with your team." : "Continue managing your projects and collaborating with your team."}
          </p>

          <form onSubmit={submit} className="mt-7" noValidate>
            {error && <p role="alert" className="mb-4 font-medium text-rose-300">{error}</p>}
            {isRegister && <Field label="Full name" id="name" value={name} onChange={edit(setName)} maxLength={80} autoComplete="name" placeholder="Your name" />}
            <Field label="Email address" id="email" type="email" value={email} onChange={edit(setEmail)} autoComplete="email" placeholder="you@example.com" />
            <Field label="Password" id="password" type="password" value={password} onChange={edit(setPassword)} autoComplete={isRegister ? "new-password" : "current-password"} placeholder="Password" hint={isRegister ? `${MIN_PASSWORD_LENGTH}+ characters` : undefined} />
            {isRegister && <Field label="Confirm password" id="confirm" type="password" value={confirm} onChange={edit(setConfirm)} autoComplete="new-password" placeholder="Confirm password" />}
            <button type="submit" disabled={busy} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-mint font-head font-bold text-ink hover:bg-[#8bf0c9] disabled:opacity-60">
              {submitLabel}
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-400">
            {isRegister ? "Already have an account? " : "New to TaskNest? "}
            <Link href={isRegister ? "/login" : "/register"} className="font-semibold text-mint">{isRegister ? "Sign in" : "Create an account"}</Link>
          </p>
        </section>
      </main>
    </div>
  );
}
