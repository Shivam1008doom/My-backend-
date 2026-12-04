import { ArrowRight, Eye, EyeOff, Lock, Mail, User, UserCheck, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useState, type FormEvent } from 'react';
import type { UserProfile } from '../types';

interface AuthScreenProps {
  onAuthenticated: (token: string, user: UserProfile) => void;
  onClose?: () => void;
  initialMode?: 'login' | 'register';
}

export function AuthScreen({
  onAuthenticated,
  onClose,
  initialMode = 'register',
}: AuthScreenProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const body =
        mode === 'register'
          ? { fullName, username, email, password }
          : { identifier, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data?.error || 'Authentication failed. Please try again.');
        setLoading(false);
        return;
      }

      onAuthenticated(data.token, data.user);
    } catch {
      setError('Unable to reach the server. Please check your connection.');
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-md glass-panel rounded-2xl p-6 sm:p-8 shadow-[0_32px_90px_rgba(0,0,0,0.85)] relative my-auto"
      >
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <h2 id="auth-modal-title" className="font-display text-2xl font-semibold text-white">
              {mode === 'register' ? 'Join Vespera Vault' : 'Member Sign In'}
            </h2>
            <p className="text-xs text-purple-200/70 mt-1">
              {mode === 'register'
                ? 'Create your member profile to purchase and unlock cards.'
                : 'Sign in with your username or email to continue.'}
            </p>
          </div>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-purple-200/70 hover:text-white hover:bg-white/10 transition-colors"
              aria-label="Close authentication modal"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className="flex items-center p-1 rounded-xl bg-black/50 border border-purple-500/20 mb-6">
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`flex-1 py-2 px-4 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              mode === 'register'
                ? 'bg-purple-600 text-white shadow-[0_0_18px_rgba(147,51,234,0.4)]'
                : 'text-purple-200/70 hover:text-white'
            }`}
          >
            Create Account
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`flex-1 py-2 px-4 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              mode === 'login'
                ? 'bg-purple-600 text-white shadow-[0_0_18px_rgba(147,51,234,0.4)]'
                : 'text-purple-200/70 hover:text-white'
            }`}
          >
            Sign In
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-rose-500/35 bg-rose-950/40 px-4 py-3 text-sm text-rose-200"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' ? (
            <>
              <div>
                <label htmlFor="auth-fullname" className="block text-xs font-medium text-purple-200/80 mb-1.5">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-purple-300/60 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="auth-fullname"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Aarav Sharma"
                    className="w-full rounded-xl bg-black/55 border border-purple-500/25 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-purple-300/35 focus:outline-none focus:border-purple-400 focus:ring-1 focus:ring-purple-500/40"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="auth-username" className="block text-xs font-medium text-purple-200/80 mb-1.5">
                    Username
                  </label>
                  <div className="relative">
                    <UserCheck className="w-4 h-4 text-purple-300/60 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-username"
                      type="text"
                      required
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="aarav_sharma"
                      className="w-full rounded-xl bg-black/55 border border-purple-500/25 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-purple-300/35 focus:outline-none focus:border-purple-400 focus:ring-1 focus:ring-purple-500/40"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="auth-email" className="block text-xs font-medium text-purple-200/80 mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-purple-300/60 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="aarav@example.com"
                      className="w-full rounded-xl bg-black/55 border border-purple-500/25 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-purple-300/35 focus:outline-none focus:border-purple-400 focus:ring-1 focus:ring-purple-500/40"
                    />
                  </div>
                </div>
              </div>
            </>
          ) : (
            <div>
              <label htmlFor="auth-identifier" className="block text-xs font-medium text-purple-200/80 mb-1.5">
                Username or Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-purple-300/60 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="auth-identifier"
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="aarav_sharma or aarav@example.com"
                  className="w-full rounded-xl bg-black/55 border border-purple-500/25 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-purple-300/35 focus:outline-none focus:border-purple-400 focus:ring-1 focus:ring-purple-500/40"
                />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="auth-password" className="block text-xs font-medium text-purple-200/80 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-purple-300/60 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="auth-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-xl bg-black/55 border border-purple-500/25 pl-10 pr-11 py-2.5 text-sm text-white placeholder:text-purple-300/35 focus:outline-none focus:border-purple-400 focus:ring-1 focus:ring-purple-500/40"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-purple-300/60 hover:text-white p-1"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-2 inline-flex items-center justify-center gap-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-60 text-white font-medium text-sm py-3 px-6 transition-all shadow-[0_0_24px_rgba(147,51,234,0.38)] whitespace-nowrap"
          >
            <span>{loading ? 'Processing...' : mode === 'register' ? 'Create Account & Continue' : 'Sign In & Continue'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </motion.div>
    </div>
  );
}
