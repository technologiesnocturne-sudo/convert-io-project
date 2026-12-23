import { ArrowLeft, ArrowRight, Github, ShieldCheck } from "lucide-react";
import { FormEvent, useState } from "react";
import { Link } from "wouter";
import { startLogin } from "@/const";
import Logo from "@/components/Logo";

const GoogleIcon = () => (
  <svg className="oauth-icon oauth-icon--google" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" /><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" /><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" /><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
  </svg>
);

export default function Login() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const beginLogin = () => { setError(""); try { startLogin(); } catch { setError("Secure sign-in is not configured in this environment yet."); } };
  const handleEmailSubmit = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); if (!email.trim()) { setError("Enter your email to continue."); return; } beginLogin(); };

  return <main className="login-shell">
    <section className="login-aside">
      <div className="login-aside__glow" aria-hidden="true" />
      <div className="login-aside__top"><Link href="/" className="login-back"><ArrowLeft size={16} aria-hidden="true" /> Back to Convert.io</Link><Logo /></div>
      <div className="login-aside__content"><h1>Keep your<br /><em>work moving.</em></h1><p>One quiet place for the files, formats, and people that keep your work going.</p><div className="login-aside__status"><span className="status-pulse" aria-hidden="true" /><span>convert protocol active</span><span className="status-line" aria-hidden="true" /><span>encrypted</span></div></div>
      <div className="login-aside__bottom"><ShieldCheck size={16} /><span>Your files stay yours.</span><span className="login-aside__code">CVT / 26</span></div>
    </section>
    <section className="login-main"><div className="login-form-wrap"><div className="mobile-login-brand"><Logo /></div><h2>Welcome,<span>sign in to continue</span></h2><p className="login-subtitle">Choose your preferred way in. Your conversion history will stay synced across devices.</p><div className="oauth-stack"><button className="oauth-button" type="button" onClick={beginLogin}><GoogleIcon /><span>Continue with Google</span><ArrowRight className="oauth-arrow" size={17} /></button><button className="oauth-button" type="button" onClick={beginLogin}><Github className="oauth-icon oauth-icon--github" size={19} /><span>Continue with GitHub</span><ArrowRight className="oauth-arrow" size={17} /></button></div><div className="form-separator"><span /><b>OR</b><span /></div><form className="email-form" onSubmit={handleEmailSubmit}><label htmlFor="email">Email address</label><input id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com" value={email} aria-invalid={Boolean(error) || undefined} aria-describedby={error ? "login-error" : undefined} onChange={(event) => { setEmail(event.target.value); setError(""); }} /><button className="oauth-button oauth-button--continue" type="submit"><span>Continue with email</span><ArrowRight size={18} /></button></form>{error && <p id="login-error" className="login-error" role="alert">{error}</p>}<p className="login-legal">By continuing, you agree to keep the quiet space useful. <a href="#privacy">Read our privacy promise</a>.</p></div><div className="login-footer"><span>convert.io / private beta</span><span>Need help? <a href="mailto:hello@convert.io">hello@convert.io</a></span></div></section>
  </main>;
}
