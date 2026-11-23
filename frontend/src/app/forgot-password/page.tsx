'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Smartphone, Mail, ArrowRight, CheckCircle2, Loader2, ArrowLeft, RefreshCw, KeyRound, ExternalLink, HelpCircle } from 'lucide-react';
import Link from 'next/link';
import { api } from '@/lib/api';

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sentSuccess, setSentSuccess] = useState(false);
  const [emailSent, setEmailSent] = useState(false);
  const [resetUrl, setResetUrl] = useState('');
  const [showSmtpGuide, setShowSmtpGuide] = useState(false);

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email.trim() || !email.includes('@')) {
      setError('Please provide a valid registered email address.');
      return;
    }

    setLoading(true);

    try {
      const res = await api.post('/auth/forgot-password', {
        email: email.trim(),
      });

      if (res.data?.success) {
        setSentSuccess(true);
        setEmailSent(Boolean(res.data?.emailSent));
        setResetUrl(res.data?.resetUrl || '');
      } else {
        setError(res.data?.message || 'Unable to process request.');
      }
    } catch (err: any) {
      console.error('Password reset request error:', err);
      setError(
        err.response?.data?.message ||
          'Failed to deliver password reset email. Please verify network or contact your shop administrator.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <div className="flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-tr from-blue-600 to-teal-400 text-white shadow-xl shadow-blue-500/30">
            <Smartphone className="w-8 h-8" />
          </div>
        </div>
        <h2 className="mt-4 text-center text-3xl font-extrabold tracking-tight text-white">
          Reset Password
        </h2>
        <p className="mt-1 text-center text-sm text-slate-400">
          Enter your registered email to receive a secure password recovery link
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-slate-800/80 backdrop-blur-xl py-8 px-6 shadow-2xl rounded-3xl sm:px-10 border border-slate-700/80">
          {error && (
            <div className="mb-5 p-3.5 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-xs sm:text-sm">
              {error}
            </div>
          )}

          {sentSuccess ? (
            emailSent ? (
              <div className="space-y-4 text-center py-2 animate-in fade-in">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
                  <CheckCircle2 className="w-8 h-8" />
                </div>

                <h3 className="text-lg font-bold text-white">Password Reset Email Sent!</h3>

                <p className="text-xs text-slate-300 leading-relaxed">
                  A password recovery email has been sent to{' '}
                  <strong className="text-emerald-400 font-semibold">{email}</strong>. Please check your inbox
                  (and Spam folder) and click the link to choose a new password.
                </p>

                <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-700/60 text-[11px] text-slate-400">
                  ⏱️ The link is valid for <strong>1 hour</strong> and can only be used once.
                </div>

                <div className="pt-3 space-y-2">
                  <Link
                    href="/login"
                    className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl shadow-lg shadow-blue-600/30 text-sm font-bold text-white bg-blue-600 hover:bg-blue-500 transition cursor-pointer"
                  >
                    <span>Return to Sign In</span>
                  </Link>

                  <button
                    type="button"
                    onClick={() => {
                      setSentSuccess(false);
                      setError('');
                    }}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs text-slate-400 hover:text-white transition"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Send to a different email</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4 text-center py-2 animate-in fade-in">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-blue-500/20 text-blue-400 flex items-center justify-center border border-blue-500/30">
                  <KeyRound className="w-8 h-8" />
                </div>

                <h3 className="text-lg font-bold text-white">Password Reset Link Ready</h3>

                <p className="text-xs text-slate-300 leading-relaxed">
                  A secure 1-hour password reset link has been generated for{' '}
                  <strong className="text-blue-400 font-semibold">{email}</strong>. Click below to choose your new password:
                </p>

                {resetUrl && (
                  <div className="pt-2">
                    <a
                      href={resetUrl}
                      className="w-full inline-flex items-center justify-center gap-2 py-3.5 px-4 rounded-xl shadow-lg shadow-blue-600/30 text-sm font-bold text-white bg-blue-600 hover:bg-blue-500 transition cursor-pointer"
                    >
                      <span>Reset My Password Now</span>
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                )}

                <div className="p-3 bg-slate-900/60 rounded-xl border border-slate-700/60 text-left text-[11px] text-slate-300 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-amber-400 flex items-center gap-1">
                      ⚠️ Note: SMTP Not Configured in Vercel
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowSmtpGuide(!showSmtpGuide)}
                      className="text-blue-400 hover:text-blue-300 text-[10px] underline"
                    >
                      {showSmtpGuide ? 'Hide details' : 'How to send real emails?'}
                    </button>
                  </div>
                  <p className="text-slate-400 leading-relaxed">
                    To send recovery emails directly into users&apos; Gmail inboxes, configure SMTP credentials in Vercel Environment Variables.
                  </p>
                  {showSmtpGuide && (
                    <div className="pt-2 border-t border-slate-700/60 text-[10px] font-mono text-slate-300 space-y-1">
                      <div>SMTP_HOST=smtp.gmail.com</div>
                      <div>SMTP_PORT=587</div>
                      <div>SMTP_USER=your-email@gmail.com</div>
                      <div>SMTP_PASSWORD=your-16-digit-app-password</div>
                    </div>
                  )}
                </div>

                <div className="pt-2 space-y-2">
                  <Link
                    href="/login"
                    className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-xs font-semibold text-slate-300 bg-slate-700/50 hover:bg-slate-700 transition"
                  >
                    <span>Back to Sign In</span>
                  </Link>

                  <button
                    type="button"
                    onClick={() => {
                      setSentSuccess(false);
                      setError('');
                    }}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-3 text-xs text-slate-400 hover:text-white transition"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Try with another email</span>
                  </button>
                </div>
              </div>
            )
          ) : (
            <form className="space-y-5" onSubmit={handleForgot}>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Registered Email Address
                </label>
                <div className="mt-1.5 relative rounded-xl shadow-sm">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Mail className="w-4 h-4" />
                  </div>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="block w-full pl-10 pr-3.5 py-2.5 bg-slate-900/80 border border-slate-700 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                    placeholder="user@proshop.pk"
                    autoComplete="email"
                  />
                </div>
              </div>

              <div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 py-3 px-4 border border-transparent rounded-xl shadow-lg shadow-blue-600/30 text-sm font-bold text-white bg-blue-600 hover:bg-blue-500 active:scale-98 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition disabled:opacity-50 cursor-pointer"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Sending Recovery Email...</span>
                    </>
                  ) : (
                    <>
                      <span>Send Recovery Link</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>

              <div className="pt-2 text-center">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 transition font-medium"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to Sign In</span>
                </Link>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
