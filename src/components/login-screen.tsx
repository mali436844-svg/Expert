"use client";

import { useState, type FormEvent } from "react";
import { ArrowRight, Check, Eye, EyeOff, Scissors, ShieldCheck, Sparkles } from "lucide-react";
import { Button } from "@/components/ui";
import { saveSessionToken } from "@/lib/client-api";
import type { AppData, User } from "@/lib/types";

export function LoginScreen({ onLogin }: { onLogin: (user: User, snapshot?: AppData) => Promise<void> }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ username, password }), credentials: "same-origin" });
      const result = await response.json() as { user?: User; token?: string; data?: AppData; error?: string };
      if (!response.ok || !result.user || !result.token) throw new Error(result.error || "Unable to sign in.");
      saveSessionToken(result.token);
      await onLogin(result.user, result.data);
    } catch (reason) {
      setError(reason instanceof TypeError ? "You appear to be offline. Connect once to verify your credentials." : reason instanceof Error ? reason.message : "Unable to sign in.");
    } finally { setLoading(false); }
  }

  return <main className="login-scene">
    <section className="login-visual" aria-label="AJ Saloon introduction">
      <div className="login-grain" /><div className="orbit orbit-one" /><div className="orbit orbit-two" />
      <header className="login-brand reveal-1"><span className="brand-glyph"><Scissors size={20} /></span><span>AJ SALOON<small>Management studio</small></span></header>
      <div className="login-statement">
        <p className="eyebrow reveal-2"><Sparkles size={14} /> Your chair. Your craft. Your numbers.</p>
        <h1><span className="headline-mask"><span className="reveal-3">Look sharp.</span></span><span className="headline-mask"><span className="reveal-4">Run <em>smarter.</em></span></span></h1>
        <p className="login-lede reveal-5">One calm place for every customer, cut and rupee. Built for the pace of your shop, even when the internet is not.</p>
      </div>
      <div className="login-proof reveal-5">
        <div><strong><Check size={15} /> Daily targets</strong><span>Electricity & shop reserves</span></div>
        <div><strong><ShieldCheck size={15} /> Private by design</strong><span>Secure admin access</span></div>
      </div>
      <div className="visual-receipt reveal-4" aria-hidden="true"><span>TODAY AT AJ</span><strong>Good craft.<br />Clear books.</strong><div><i /><i /><i /><i /><i /></div><small>EST. WITH CARE · PKR</small></div>
    </section>
    <section className="login-form-side">
      <div className="mobile-login-brand"><span className="brand-glyph"><Scissors size={18} /></span>AJ SALOON</div>
      <form onSubmit={submit} className="login-form reveal-5" autoComplete="off">
        <p className="eyebrow">Admin access</p><h2>Welcome back.</h2><p className="form-intro">Sign in to open your salon workspace.</p>
        <label className="field"><span>Username</span><input value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="off" required autoFocus /></label>
        <label className="field"><span>Password</span><div className="password-input"><input type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="off" required /><button type="button" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={18} /> : <Eye size={18} />}</button></div></label>
        {error && <div className="form-error" role="alert">{error}</div>}
        <Button type="submit" loading={loading} className="login-submit">{loading ? "Opening workspace" : "Sign in"}<ArrowRight size={17} /></Button>
      </form>
      <footer className="login-footer">AJ Saloon DMS <span>·</span> Installable on mobile & desktop <span>·</span> v1.0</footer>
    </section>
  </main>;
}
