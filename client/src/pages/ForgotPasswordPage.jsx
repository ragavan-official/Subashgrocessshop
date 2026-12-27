import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Mail,
  Lock,
  KeyRound,
  AlertCircle,
  CheckCircle2,
  RotateCw,
} from 'lucide-react';
import api from '../api/axios';
import SEO from '../components/SEO';
import { useToast } from '../context/ToastContext';
import {
  Auth3DStage,
  Auth3DField,
  Auth3DSubmitButton,
} from '../components/auth/Auth3DStage';
import { useRateLimitCountdown } from '../hooks/useRateLimitCountdown';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function ForgotPasswordPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  // Steps: 1 = Request OTP, 2 = Verify OTP, 3 = Set New Password
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState(location.state?.email || '');
  const [otp, setOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [maskedEmail, setMaskedEmail] = useState('');
  const [devMode, setDevMode] = useState(false);
  const [devOtp, setDevOtp] = useState('');
  const [cooldown, setCooldown] = useState(0);

  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [shakeKey, setShakeKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const rateLimit = useRateLimitCountdown();

  const redirectTimerRef = useRef(null);
  const [reducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  useEffect(() => {
    return () => {
      if (redirectTimerRef.current) clearTimeout(redirectTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const triggerShake = () => setShakeKey((k) => k + 1);

  const validateEmail = () => {
    const clean = email.trim();
    if (!clean) return 'Enter your registered email address';
    if (!EMAIL_RE.test(clean)) return 'Please enter a valid email address';
    return '';
  };

  const handleRequestOtp = async (e) => {
    e?.preventDefault();
    if (submitting || rateLimit.isBlocked) return;
    setFormError('');
    setSuccessMsg('');

    const emailErr = validateEmail();
    if (emailErr) {
      setFieldErrors({ email: emailErr });
      triggerShake();
      return;
    }

    try {
      setSubmitting(true);
      const { data } = await api.post('/auth/forgot-password', {
        email: email.trim().toLowerCase(),
      });
      setMaskedEmail(data.maskedEmail || '');
      setDevMode(Boolean(data.devMode));
      setDevOtp(data.devOtp || '');
      setCooldown(data.cooldownSeconds || 45);
      setOtp('');
      setFieldErrors({});
      setStep(2);
      toast.success(
        data.devMode
          ? `OTP generated (${data.maskedEmail})`
          : `OTP sent to ${data.maskedEmail}`
      );
    } catch (error) {
      rateLimit.startFromError(error);
      const msg = error.response?.data?.message || 'Could not send OTP email right now';
      if (error.response?.data?.retryAfterSeconds) {
        setCooldown(error.response.data.retryAfterSeconds);
      }
      setFormError(msg);
      toast.error(msg);
      triggerShake();
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (submitting || rateLimit.isBlocked) return;
    setFormError('');
    setSuccessMsg('');

    const cleanOtp = otp.replace(/\D/g, '');
    if (!/^\d{6}$/.test(cleanOtp)) {
      setFieldErrors({ otp: 'Enter the 6-digit OTP sent to your email' });
      triggerShake();
      return;
    }

    try {
      setSubmitting(true);
      const { data } = await api.post('/auth/verify-reset-otp', {
        email: email.trim().toLowerCase(),
        otp: cleanOtp,
      });
      setResetToken(data.resetToken);
      setFieldErrors({});
      setDevOtp('');
      setStep(3);
      toast.success('OTP verified! Set your new password.');
    } catch (error) {
      rateLimit.startFromError(error);
      const msg = error.response?.data?.message || 'OTP verification failed';
      setFormError(msg);
      toast.error(msg);
      triggerShake();
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (submitting || successMsg || rateLimit.isBlocked) return;
    setFormError('');

    const errs = {};
    if (!newPassword || newPassword.length < 6) {
      errs.newPassword = 'Password must be at least 6 characters';
    }
    if (confirmPassword !== newPassword) {
      errs.confirmPassword = 'Passwords do not match';
    }
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      triggerShake();
      return;
    }

    try {
      setSubmitting(true);
      const { data } = await api.post('/auth/reset-password', {
        resetToken,
        newPassword,
      });
      setSuccessMsg(data.message || 'Password updated! Redirecting to login...');
      toast.success('Password updated successfully!');
      redirectTimerRef.current = setTimeout(() => {
        navigate('/login', {
          replace: true,
          state: { identifier: email.trim().toLowerCase() },
        });
      }, reducedMotion ? 150 : 900);
    } catch (error) {
      rateLimit.startFromError(error);
      const msg = error.response?.data?.message || 'Could not reset password';
      setFormError(msg);
      toast.error(msg);
      triggerShake();
    } finally {
      setSubmitting(false);
    }
  };

  const stepMeta = {
    1: {
      heading: 'Forgot Password',
      subtitle: 'We will send a 6-digit OTP to your email',
      gradient: 'orange-green',
    },
    2: {
      heading: 'Verify Email OTP',
      subtitle: maskedEmail
        ? `Enter the 6-digit code sent to ${maskedEmail}`
        : 'Enter the 6-digit OTP sent to your email',
      gradient: 'green',
    },
    3: {
      heading: 'New Password',
      subtitle: 'Create a strong password for your account',
      gradient: 'green',
    },
  }[step];

  return (
    <>
      <SEO title="Forgot Password | Subash Groceries Shop" path="/forgot-password" noindex />
      <Auth3DStage
        mode={`forgot-${step}`}
        heading={stepMeta.heading}
        headingGradient={stepMeta.gradient}
        subtitle={stepMeta.subtitle}
        shakeKey={shakeKey}
      >
      {/* Compact Step Progress Pills */}
      <div className="mb-4 grid grid-cols-3 gap-1.5 text-center text-[10px] font-bold">
        {[
          { num: 1, label: 'Email' },
          { num: 2, label: 'Verify OTP' },
          { num: 3, label: 'Password' },
        ].map(({ num, label }) => {
          const done = step > num;
          const active = step === num;
          return (
            <div
              key={num}
              className={`rounded-full px-2 py-1 transition ${
                done
                  ? 'bg-brand-100 text-brand-800'
                  : active
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'bg-white/70 text-slate-400'
              }`}
            >
              {num}. {label}
            </div>
          );
        })}
      </div>

      {/* Step 1: Enter Email Address */}
      {step === 1 && (
        <form onSubmit={handleRequestOtp} noValidate className="space-y-4">
          <Auth3DField
            id="forgot-email"
            label="Email Address"
            icon={Mail}
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (fieldErrors.email) setFieldErrors({});
              if (formError) setFormError('');
            }}
            placeholder="you@example.com"
            autoComplete="email"
            error={fieldErrors.email}
            delay={0.05}
            reducedMotion={reducedMotion}
          />

          {(formError || rateLimit.isBlocked) && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50/90 px-3.5 py-2.5 text-xs font-semibold text-red-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
              <span>
                {formError || 'Too many requests.'}
                {rateLimit.isBlocked && (
                  <span className="mt-0.5 block font-mono text-[11px] font-bold text-red-800">
                    Try again in {rateLimit.formatted}
                  </span>
                )}
              </span>
            </div>
          )}

          <Auth3DSubmitButton
            submitting={submitting}
            disabled={rateLimit.isBlocked}
            label="Send OTP to Email"
          />
        </form>
      )}

      {/* Step 2: Verify 6-digit Email OTP */}
      {step === 2 && (
        <form onSubmit={handleVerifyOtp} noValidate className="space-y-4">
          {devMode && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/90 p-3 text-left text-xs text-amber-900">
              <p className="font-bold">Email Dev Mode</p>
              <p className="mt-0.5 text-[11px] text-amber-800">
                Test OTP:{' '}
                <strong className="rounded bg-white px-1.5 py-0.5 font-mono text-sm tracking-widest text-slate-900">
                  {devOtp}
                </strong>
              </p>
            </div>
          )}

          <Auth3DField
            id="forgot-otp"
            label="6-Digit Email OTP"
            icon={KeyRound}
            type="text"
            inputMode="numeric"
            maxLength={6}
            value={otp}
            onChange={(e) => {
              setOtp(e.target.value.replace(/\D/g, '').slice(0, 6));
              if (fieldErrors.otp) setFieldErrors({});
              if (formError) setFormError('');
            }}
            placeholder="Enter 6-digit code"
            autoComplete="one-time-code"
            error={fieldErrors.otp}
            delay={0.05}
            reducedMotion={reducedMotion}
          />

          {(formError || rateLimit.isBlocked) && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50/90 px-3.5 py-2.5 text-xs font-semibold text-red-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
              <span>
                {formError || 'Too many requests.'}
                {rateLimit.isBlocked && (
                  <span className="mt-0.5 block font-mono text-[11px] font-bold text-red-800">
                    Try again in {rateLimit.formatted}
                  </span>
                )}
              </span>
            </div>
          )}

          <Auth3DSubmitButton
            submitting={submitting}
            disabled={rateLimit.isBlocked}
            label="Verify OTP"
          />

          <div className="flex items-center justify-between text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setStep(1);
                setFormError('');
                setFieldErrors({});
              }}
              className="cursor-pointer text-slate-600 hover:text-brand-700 hover:underline"
            >
              Change email
            </button>
            <button
              type="button"
              disabled={cooldown > 0 || submitting || rateLimit.isBlocked}
              onClick={handleRequestOtp}
              className="inline-flex cursor-pointer items-center gap-1 text-brand-700 hover:underline disabled:cursor-not-allowed disabled:text-slate-400"
            >
              <RotateCw className="h-3 w-3" />
              {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
            </button>
          </div>
        </form>
      )}

      {/* Step 3: Update Password */}
      {step === 3 && (
        <form onSubmit={handleResetPassword} noValidate className="space-y-4">
          <Auth3DField
            id="reset-new-password"
            label="New Password"
            icon={Lock}
            type="password"
            value={newPassword}
            onChange={(e) => {
              setNewPassword(e.target.value);
              if (fieldErrors.newPassword) setFieldErrors((p) => ({ ...p, newPassword: '' }));
              if (formError) setFormError('');
            }}
            placeholder="Minimum 6 characters"
            autoComplete="new-password"
            showPasswordToggle
            error={fieldErrors.newPassword}
            delay={0.05}
            reducedMotion={reducedMotion}
          />

          <Auth3DField
            id="reset-confirm-password"
            label="Confirm New Password"
            icon={Lock}
            type="password"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (fieldErrors.confirmPassword)
                setFieldErrors((p) => ({ ...p, confirmPassword: '' }));
              if (formError) setFormError('');
            }}
            placeholder="Re-enter new password"
            autoComplete="new-password"
            showPasswordToggle
            error={fieldErrors.confirmPassword}
            delay={0.11}
            reducedMotion={reducedMotion}
          />

          {(formError || rateLimit.isBlocked) && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50/90 px-3.5 py-2.5 text-xs font-semibold text-red-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
              <span>
                {formError || 'Too many requests.'}
                {rateLimit.isBlocked && (
                  <span className="mt-0.5 block font-mono text-[11px] font-bold text-red-800">
                    Try again in {rateLimit.formatted}
                  </span>
                )}
              </span>
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="flex items-start gap-2 rounded-xl border border-brand-200 bg-brand-50/90 px-3.5 py-2.5 text-xs font-semibold text-brand-800"
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
              <span>{successMsg}</span>
            </div>
          )}

          <Auth3DSubmitButton
            submitting={submitting}
            disabled={rateLimit.isBlocked}
            label="Update Password"
          />
        </form>
      )}

      <p className="relative z-20 mt-5 text-center text-sm text-slate-600">
        Remember your password?{' '}
        <Link
          to="/login"
          className="inline-block cursor-pointer rounded font-bold text-brand-700 underline-offset-2 transition hover:text-brand-800 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
        >
          Login here
        </Link>
      </p>
    </Auth3DStage>
    </>
  );
}
