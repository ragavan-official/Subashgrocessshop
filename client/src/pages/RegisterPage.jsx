import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { User, Mail, Phone, Lock, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import SEO from '../components/SEO';
import { useToast } from '../context/ToastContext';
import {
  Auth3DStage,
  Auth3DField,
  Auth3DSubmitButton,
} from '../components/auth/Auth3DStage';
import { useRateLimitCountdown } from '../hooks/useRateLimitCountdown';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RegisterPage() {
  const { register } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const rawFrom = location.state?.from || '/';
  const redirectTo = rawFrom.startsWith('/admin') ? '/' : rawFrom;

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
  });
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

  const triggerShake = () => setShakeKey((k) => k + 1);

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (fieldErrors[field]) setFieldErrors((prev) => ({ ...prev, [field]: '' }));
    if (formError) setFormError('');
  };

  const validate = () => {
    const errs = {};
    const name = form.name.trim();
    const email = form.email.trim();
    const phoneDigits = form.phone.replace(/\D/g, '');

    if (!name || name.length < 2) {
      errs.name = 'Full name must be at least 2 characters';
    }
    if (!email) {
      errs.email = 'Email address is required';
    } else if (!EMAIL_RE.test(email)) {
      errs.email = 'Please enter a valid email address';
    }
    if (!/^\d{10}$/.test(phoneDigits)) {
      errs.phone = 'Enter a valid 10-digit phone number';
    }
    if (!form.password || form.password.length < 6) {
      errs.password = 'Password must be at least 6 characters';
    }

    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting || successMsg || rateLimit.isBlocked) return;

    setFormError('');
    if (!validate()) {
      triggerShake();
      return;
    }

    try {
      setSubmitting(true);
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.replace(/\D/g, ''),
        password: form.password,
      });
      toast.success('Account created! Welcome to Subash Groceries Shop.');
      setSuccessMsg('Account created! Redirecting to fresh groceries...');

      redirectTimerRef.current = setTimeout(() => {
        navigate(redirectTo, { replace: true });
      }, reducedMotion ? 100 : 480);
    } catch (error) {
      rateLimit.startFromError(error);
      const msg = error.response?.data?.message || 'Registration failed';
      setFormError(msg);
      toast.error(msg);
      triggerShake();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <SEO title="Create Account | Subash Groceries Shop" path="/register" noindex />
      <Auth3DStage
        mode="signup"
        heading="Create Account"
        headingGradient="orange-green"
        subtitle="Fresh groceries delivered to your doorstep"
        shakeKey={shakeKey}
      >
      <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
        <Auth3DField
          id="signup-name"
          label="Full Name"
          icon={User}
          type="text"
          value={form.name}
          onChange={(e) => updateField('name', e.target.value)}
          placeholder="Subash Kumar"
          autoComplete="name"
          error={fieldErrors.name}
          delay={0.05}
          reducedMotion={reducedMotion}
        />

        <Auth3DField
          id="signup-email"
          label="Email Address"
          icon={Mail}
          type="email"
          value={form.email}
          onChange={(e) => updateField('email', e.target.value)}
          placeholder="you@example.com"
          autoComplete="email"
          error={fieldErrors.email}
          delay={0.11}
          reducedMotion={reducedMotion}
        />

        <Auth3DField
          id="signup-phone"
          label="Phone Number"
          icon={Phone}
          type="tel"
          inputMode="numeric"
          maxLength={10}
          value={form.phone}
          onChange={(e) => updateField('phone', e.target.value)}
          placeholder="9876543210"
          autoComplete="tel"
          error={fieldErrors.phone}
          delay={0.17}
          reducedMotion={reducedMotion}
        />

        <Auth3DField
          id="signup-password"
          label="Password"
          icon={Lock}
          type="password"
          value={form.password}
          onChange={(e) => updateField('password', e.target.value)}
          placeholder="Minimum 6 characters"
          autoComplete="new-password"
          showPasswordToggle
          error={fieldErrors.password}
          delay={0.23}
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

        <div className="pt-1">
          <Auth3DSubmitButton
            submitting={submitting}
            disabled={rateLimit.isBlocked}
            label="Sign Up"
          />
        </div>
      </form>

      <p className="relative z-20 mt-5 text-center text-sm text-slate-600">
        Already have an account?{' '}
        <Link
          to="/login"
          state={location.state}
          className="inline-block cursor-pointer rounded font-bold text-brand-700 underline-offset-2 transition hover:text-brand-800 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
        >
          Login here
        </Link>
      </p>
    </Auth3DStage>
    </>
  );
}
