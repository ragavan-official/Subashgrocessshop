import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Mail, Phone, Lock, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  Auth3DStage,
  Auth3DField,
  Auth3DSubmitButton,
} from '../components/auth/Auth3DStage';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const isPhoneLike = (val) => {
  const s = String(val || '').trim();
  return Boolean(s) && !s.includes('@') && /^[+\d\s\-()]+$/.test(s);
};

export default function LoginPage() {
  const { login } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/';

  const [identifier, setIdentifier] = useState(location.state?.identifier || '');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [shakeKey, setShakeKey] = useState(0);
  const [submitting, setSubmitting] = useState(false);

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

  const validate = () => {
    const errs = {};
    const clean = identifier.trim();
    if (!clean) {
      errs.identifier = 'Email address or phone number is required';
    } else if (clean.includes('@')) {
      if (!EMAIL_RE.test(clean)) {
        errs.identifier = 'Please enter a valid email address';
      }
    } else {
      const digits = clean.replace(/\D/g, '');
      if (digits.length < 10) {
        errs.identifier = 'Enter a valid email or 10-digit phone number';
      }
    }

    if (!password) {
      errs.password = 'Password is required';
    } else if (password.length < 6) {
      errs.password = 'Password must be at least 6 characters';
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting || successMsg) return;

    setFormError('');
    if (!validate()) {
      triggerShake();
      return;
    }

    try {
      setSubmitting(true);
      const user = await login(identifier.trim(), password);
      const firstName = user.name?.split(' ')[0] || 'back';
      toast.success(`Welcome back, ${firstName}!`);
      setSuccessMsg(`Signed in as ${firstName}. Redirecting...`);

      const destination =
        user.role === 'admin' && redirectTo === '/'
          ? '/admin'
          : user.role !== 'admin' && redirectTo.startsWith('/admin')
          ? '/'
          : redirectTo;

      redirectTimerRef.current = setTimeout(() => {
        navigate(destination, { replace: true });
      }, reducedMotion ? 100 : 480);
    } catch (error) {
      const msg = error.response?.data?.message || 'Login failed';
      setFormError(msg);
      toast.error(msg);
      triggerShake();
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoFill = (demoEmail, demoPassword, roleLabel) => {
    if (!demoEmail || !demoPassword) {
      setFormError(`Set ${roleLabel} demo env vars in client/.env to use Quick Demo Fill.`);
      triggerShake();
      return;
    }
    setIdentifier(demoEmail);
    setPassword(demoPassword);
    setFieldErrors({});
    setFormError('');
  };

  const showPhoneIcon = isPhoneLike(identifier);

  return (
    <Auth3DStage
      mode="login"
      heading="Welcome Back"
      headingGradient="green"
      subtitle="Sign in with email or phone number"
      shakeKey={shakeKey}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <Auth3DField
          id="login-identifier"
          label="Email or Phone Number"
          icon={showPhoneIcon ? Phone : Mail}
          type="text"
          value={identifier}
          onChange={(e) => {
            setIdentifier(e.target.value);
            if (fieldErrors.identifier) setFieldErrors((p) => ({ ...p, identifier: '' }));
            if (formError) setFormError('');
          }}
          placeholder="you@example.com or 9876543210"
          autoComplete="username"
          error={fieldErrors.identifier}
          delay={0.08}
          reducedMotion={reducedMotion}
        />

        <div>
          <Auth3DField
            id="login-password"
            label="Password"
            icon={Lock}
            type="password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: '' }));
              if (formError) setFormError('');
            }}
            placeholder="Enter your password"
            autoComplete="current-password"
            showPasswordToggle
            error={fieldErrors.password}
            delay={0.16}
            reducedMotion={reducedMotion}
          />
          <div className="mt-1.5 flex justify-end">
            <Link
              to="/forgot-password"
              state={{ email: identifier.includes('@') ? identifier.trim() : '' }}
              className="inline-block cursor-pointer rounded text-xs font-bold text-brand-700 underline-offset-2 transition hover:text-brand-800 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
            >
              Forgot password?
            </Link>
          </div>
        </div>

        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50/90 px-3.5 py-2.5 text-xs font-semibold text-red-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
            <span>{formError}</span>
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
          <Auth3DSubmitButton submitting={submitting} label="Login" />
        </div>
      </form>

      {/* Development-only Quick Demo Fill (stripped from production builds) */}
      {import.meta.env.DEV && (
        <div className="mt-5 rounded-2xl border border-white/80 bg-white/60 p-3.5 shadow-inner backdrop-blur-sm">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-slate-600">
            Quick Demo Fill
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() =>
                handleDemoFill(
                  import.meta.env.VITE_DEMO_CUSTOMER_EMAIL,
                  import.meta.env.VITE_DEMO_CUSTOMER_PASSWORD,
                  'customer'
                )
              }
              className="rounded-xl border border-brand-200 bg-white px-2.5 py-1.5 text-xs font-bold text-brand-700 shadow-sm transition hover:border-brand-400 hover:bg-brand-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
            >
              Customer Demo
            </button>
            <button
              type="button"
              onClick={() =>
                handleDemoFill(
                  import.meta.env.VITE_DEMO_ADMIN_EMAIL,
                  import.meta.env.VITE_DEMO_ADMIN_PASSWORD,
                  'admin'
                )
              }
              className="rounded-xl border border-accent-200 bg-white px-2.5 py-1.5 text-xs font-bold text-accent-700 shadow-sm transition hover:border-accent-400 hover:bg-accent-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-accent-500"
            >
              Admin Demo
            </button>
          </div>
        </div>
      )}

      <p className="relative z-20 mt-5 text-center text-sm text-slate-600">
        New to Subash Groceries?{' '}
        <Link
          to="/register"
          state={location.state}
          className="inline-block cursor-pointer rounded font-bold text-brand-700 underline-offset-2 transition hover:text-brand-800 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
        >
          Create account
        </Link>
      </p>
    </Auth3DStage>
  );
}
