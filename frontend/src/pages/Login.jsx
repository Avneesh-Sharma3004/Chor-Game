import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Crown, Eye, EyeOff, Lock, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import Input from '../components/common/Input';
import Button from '../components/common/Button';
import { RoleDeckPreview } from '../components/cards/RoleDeckPreview';
import { notify } from '../components/common/Toast';
import { getErrorMessage } from '../utils/formatters';
import { ROUTES } from '../constants/routes';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ username: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.username.trim() || !form.password) {
      setError('Please enter both username and password.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await login({
        username: form.username.trim(),
        password: form.password,
      });
      notify.gold(`Welcome back, ${user.username}!`);
      navigate(ROUTES.HOME, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid username or password.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-background">
      {/* Showcase panel */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden items-center justify-center p-12 border-r border-white/[0.06]">
        <div className="max-w-lg text-center space-y-8 relative z-10">
          <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-gold/10 border border-gold/30 text-gold text-xs font-semibold uppercase tracking-widest">
            <Crown className="w-4 h-4" />
            Real-Time 4-Player Strategy
          </div>
          <div className="space-y-3">
            <h1 className="font-display text-5xl font-extrabold text-text leading-tight">
              Chor-Sipahi
              <span className="block text-gold text-3xl mt-1">Royal Arena</span>
            </h1>
            <p className="text-muted text-sm leading-relaxed">
              Gather four friends, draw your secret royal parchi, and outsmart
              the court. Can the Mantri unmask the Chor before the clock runs out?
            </p>
          </div>
          <RoleDeckPreview />
        </div>
      </div>

      {/* Form panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md glass-panel p-8 space-y-6"
        >
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-gold to-amber-600 flex items-center justify-center mx-auto shadow-gold">
              <Crown className="w-6 h-6 text-[#090B16]" />
            </div>
            <h2 className="font-display text-2xl font-bold text-text">
              Sign In to Play
            </h2>
            <p className="text-sm text-muted">
              Enter your unique username to rejoin the court
            </p>
          </div>

          {error && (
            <div className="p-3.5 rounded-xl bg-danger/10 border border-danger/35 text-sm text-red-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Username"
              name="username"
              placeholder="Enter your username"
              icon={User}
              value={form.username}
              onChange={handleChange}
              autoComplete="username"
              autoFocus
            />

            <Input
              label="Password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter your password"
              icon={Lock}
              value={form.password}
              onChange={handleChange}
              autoComplete="current-password"
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="text-muted hover:text-text"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              }
            />

            <Button
              type="submit"
              variant="gold"
              size="lg"
              fullWidth
              loading={submitting}
            >
              Enter the Arena
            </Button>
          </form>

          <p className="text-center text-sm text-muted">
            New to Chor-Sipahi?{' '}
            <Link
              to={ROUTES.REGISTER}
              className="text-gold hover:text-gold/80 font-semibold"
            >
              Create an account
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
