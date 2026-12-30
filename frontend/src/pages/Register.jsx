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
import { validatePassword, validateUsername } from '../utils/validators';
import { ROUTES } from '../constants/routes';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    username: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: '', general: '' }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const nextErrors = {};
    const usernameErr = validateUsername(form.username);
    const passwordErr = validatePassword(form.password);
    if (usernameErr) nextErrors.username = usernameErr;
    if (passwordErr) nextErrors.password = passwordErr;
    if (form.password !== form.confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      const user = await register({
        username: form.username.trim(),
        password: form.password,
        confirmPassword: form.confirmPassword,
      });
      notify.gold(`Welcome to Chor-Sipahi, ${user.username}!`);
      navigate(ROUTES.HOME, { replace: true });
    } catch (err) {
      setErrors({ general: getErrorMessage(err, 'Registration failed.') });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-background">
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden items-center justify-center p-12 border-r border-white/[0.06]">
        <div className="max-w-lg text-center space-y-8">
          <div className="inline-flex items-center gap-3 px-4 py-2 rounded-full bg-primary/15 border border-primary/35 text-[#C4B5FD] text-xs font-semibold uppercase tracking-widest">
            <Crown className="w-4 h-4 text-gold" />
            Claim Your Royal Title
          </div>
          <div className="space-y-3">
            <h1 className="font-display text-5xl font-extrabold text-text leading-tight">
              Play Real-Time
              <span className="block text-gold text-3xl mt-1">Raja • Mantri • Sipahi • Chor</span>
            </h1>
            <p className="text-muted text-sm leading-relaxed">
              Every player receives a unique backend ID, live online presence,
              persistent match history, and a spot on the global leaderboard.
            </p>
          </div>
          <RoleDeckPreview />
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md glass-panel p-8 space-y-6"
        >
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary to-secondary flex items-center justify-center mx-auto shadow-primary">
              <Crown className="w-6 h-6 text-white" />
            </div>
            <h2 className="font-display text-2xl font-bold text-text">
              Create Player Account
            </h2>
            <p className="text-sm text-muted">
              Choose a unique username (3–20 characters)
            </p>
          </div>

          {errors.general && (
            <div className="p-3.5 rounded-xl bg-danger/10 border border-danger/35 text-sm text-red-300">
              {errors.general}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Username"
              name="username"
              placeholder="e.g. royal_mantri"
              hint="Letters, numbers, and underscores only"
              icon={User}
              value={form.username}
              onChange={handleChange}
              error={errors.username}
              autoComplete="username"
              autoFocus
            />

            <Input
              label="Password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              placeholder="At least 6 characters"
              icon={Lock}
              value={form.password}
              onChange={handleChange}
              error={errors.password}
              autoComplete="new-password"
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

            <Input
              label="Confirm Password"
              name="confirmPassword"
              type={showPassword ? 'text' : 'password'}
              placeholder="Re-enter your password"
              icon={Lock}
              value={form.confirmPassword}
              onChange={handleChange}
              error={errors.confirmPassword}
              autoComplete="new-password"
            />

            <Button
              type="submit"
              variant="gold"
              size="lg"
              fullWidth
              loading={submitting}
            >
              Register & Enter
            </Button>
          </form>

          <p className="text-center text-sm text-muted">
            Already have an account?{' '}
            <Link
              to={ROUTES.LOGIN}
              className="text-gold hover:text-gold/80 font-semibold"
            >
              Sign in
            </Link>
          </p>
        </motion.div>
      </div>
    </div>
  );
}
