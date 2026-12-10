import React, { useState } from 'react';
import {
  X,
  Mail,
  Lock,
  User as UserIcon,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import {
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import { BRAND_LOGO_SRC } from './BrandLogo';
import { STORE_NAME } from '../data/catalog';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (message: string) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  onClose,
  onSuccess,
}) => {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loadingEmail, setLoadingEmail] = useState(false);
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  if (!open) return null;

  const mapAuthError = (err: unknown): string => {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: unknown }).code)
        : '';
    switch (code) {
      case 'auth/operation-not-allowed':
        return 'Email & Password sign-in is not yet enabled in Firebase Console (Authentication -> Sign-in method -> Email/Password). You can use Continue with Google below right now.';
      case 'auth/invalid-credential':
      case 'auth/wrong-password':
      case 'auth/user-not-found':
        return 'Incorrect email or password. Please check your details or create a new account.';
      case 'auth/email-already-in-use':
        return 'An account already exists for this email. Switch to Sign In above.';
      case 'auth/weak-password':
        return 'Password must be at least 6 characters long.';
      case 'auth/invalid-email':
        return 'Please enter a valid email address.';
      case 'auth/too-many-requests':
        return 'Too many attempts. Please wait a moment and try again.';
      default:
        return err instanceof Error ? err.message : 'Unable to sign in. Please try again.';
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loadingEmail || loadingGoogle) return;
    setErrorMsg('');
    setInfoMsg('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail || password.length < 6) {
      setErrorMsg('Please enter your email and a password of at least 6 characters.');
      return;
    }

    setLoadingEmail(true);
    try {
      if (mode === 'signup') {
        const cleanName = fullName.trim() || trimmedEmail.split('@')[0] || 'Kitchen Shopper';
        const cred = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
        await updateProfile(cred.user, { displayName: cleanName.slice(0, 100) });
        try {
          await sendEmailVerification(cred.user);
        } catch {
          // Ignore verification email throttling
        }
        onSuccess(`Account created! Welcome to ${STORE_NAME}.`);
      } else {
        await signInWithEmailAndPassword(auth, trimmedEmail, password);
        onSuccess(`Signed in to ${STORE_NAME}!`);
      }
      onClose();
    } catch (err: unknown) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setLoadingEmail(false);
    }
  };

  const handleForgotPassword = async () => {
    setErrorMsg('');
    setInfoMsg('');
    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setErrorMsg('Enter your email address above first so we can send a reset link.');
      return;
    }
    try {
      await sendPasswordResetEmail(auth, trimmedEmail);
      setInfoMsg(`Password reset email sent to ${trimmedEmail}.`);
    } catch (err: unknown) {
      setErrorMsg(mapAuthError(err));
    }
  };

  const handleGoogleContinue = async () => {
    if (loadingGoogle || loadingEmail) return;
    setErrorMsg('');
    setInfoMsg('');
    setLoadingGoogle(true);
    try {
      await signInWithPopup(auth, googleProvider);
      onSuccess(`Welcome to ${STORE_NAME}!`);
      onClose();
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request'
      ) {
        setInfoMsg('Google sign-in window was closed. Click Continue with Google whenever ready.');
      } else if (code === 'auth/popup-blocked') {
        setErrorMsg('Browser popup was blocked. Please allow popups or sign in with Email & Password above.');
      } else {
        setErrorMsg(mapAuthError(err));
      }
    } finally {
      setLoadingGoogle(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#1F1915]/55 backdrop-blur-xs sm:p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Sign in to R. Ebuka Complete Kitchen"
    >
      <div className="w-full max-w-md rounded-t-[28px] sm:rounded-[28px] bg-[#FAF6F0] border border-[#E5DAC9] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#EA580C] to-[#F97316] px-6 py-4 flex items-center justify-between text-white">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full overflow-hidden ring-2 ring-[#FAF6F0]/80 bg-[#1D4ED8] shrink-0">
              <img
                src={BRAND_LOGO_SRC}
                alt={STORE_NAME}
                className="h-full w-full object-cover scale-[1.18]"
              />
            </div>
            <div>
              <h2 className="font-display text-base font-extrabold leading-tight">
                {STORE_NAME}
              </h2>
              <p className="text-[11px] text-[#FEF3C7]">
                Account, Order Tracking &amp; Loyalty Rewards
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign in"
            className="h-8 w-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Mode Tabs */}
          <div className="grid grid-cols-2 rounded-full bg-[#EFE7DB] p-1">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setErrorMsg('');
                setInfoMsg('');
              }}
              className={`rounded-full py-2 text-xs font-bold transition-colors ${
                mode === 'signin'
                  ? 'bg-white text-[#1F1915] shadow-xs'
                  : 'text-[#63584E] hover:text-[#1F1915]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setErrorMsg('');
                setInfoMsg('');
              }}
              className={`rounded-full py-2 text-xs font-bold transition-colors ${
                mode === 'signup'
                  ? 'bg-white text-[#1F1915] shadow-xs'
                  : 'text-[#63584E] hover:text-[#1F1915]'
              }`}
            >
              Create Account
            </button>
          </div>

          {/* Email & Password Form */}
          <form onSubmit={handleEmailAuth} className="space-y-3.5">
            {mode === 'signup' && (
              <div>
                <label className="block text-xs font-semibold text-[#574D44] mb-1">
                  Full Name
                </label>
                <div className="relative">
                  <UserIcon className="h-4 w-4 text-[#8C7F72] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ebuka Okafor"
                    className="w-full rounded-xl bg-white border border-[#DFD5C7] pl-10 pr-3.5 py-2.5 text-sm text-[#1F1915] focus:outline-none focus:border-[#EA580C]"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#574D44] mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="h-4 w-4 text-[#8C7F72] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl bg-white border border-[#DFD5C7] pl-10 pr-3.5 py-2.5 text-sm text-[#1F1915] focus:outline-none focus:border-[#EA580C]"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-[#574D44]">
                  Password
                </label>
                {mode === 'signin' && (
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    className="text-[11px] font-semibold text-[#1D4ED8] hover:underline"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <Lock className="h-4 w-4 text-[#8C7F72] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-xl bg-white border border-[#DFD5C7] pl-10 pr-10 py-2.5 text-sm text-[#1F1915] focus:outline-none focus:border-[#EA580C]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8C7F72] hover:text-[#1F1915]"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {errorMsg && (
              <div className="rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700 flex items-start gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {infoMsg && (
              <div className="rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] p-3 text-xs text-[#1E3A8A] flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-[#1D4ED8]" />
                <span>{infoMsg}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loadingEmail || loadingGoogle}
              className="w-full rounded-full bg-[#EA580C] hover:bg-[#C2410C] disabled:opacity-60 text-white font-bold py-3 px-5 text-sm transition-colors shadow-xs"
            >
              {loadingEmail
                ? mode === 'signup'
                  ? 'Creating Account...'
                  : 'Signing In...'
                : mode === 'signup'
                  ? 'Create Account with Email'
                  : 'Sign In with Email'}
            </button>
          </form>

          {/* Divider */}
          <div className="relative flex items-center justify-center">
            <div className="border-t border-[#DFD5C7] w-full" />
            <span className="bg-[#FAF6F0] px-3 text-[11px] font-semibold uppercase tracking-wider text-[#8C7F72]">
              or
            </span>
            <div className="border-t border-[#DFD5C7] w-full" />
          </div>

          {/* Continue with Google */}
          <button
            type="button"
            disabled={loadingGoogle || loadingEmail}
            onClick={handleGoogleContinue}
            className="w-full flex items-center justify-center gap-2.5 rounded-full bg-white hover:bg-[#F8F4EE] border border-[#DFD5C7] text-[#1F1915] font-bold py-3 px-5 text-sm transition-colors shadow-xs"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.09.73-2.48 1.16-4.22 1.16-3.24 0-5.99-2.19-6.97-5.14H1.02v3.14C3.04 21.15 7.21 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.03 14.01A7.19 7.19 0 0 1 4.65 12c0-.7.13-1.38.38-2.01V6.85H1.02A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.02 5.15l4.01-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.8 0 3.41.62 4.68 1.84l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.04 2.85 1.02 6.85l4.01 3.14C6.01 6.94 8.76 4.75 12 4.75Z"
              />
            </svg>
            {loadingGoogle ? 'Connecting to Google...' : 'Continue with Google'}
          </button>
        </div>
      </div>
    </div>
  );
};
