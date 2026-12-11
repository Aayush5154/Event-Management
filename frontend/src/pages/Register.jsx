import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';

import Alert from '../components/Alert.jsx';
import Button from '../components/Button.jsx';
import Field from '../components/Field.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { getErrorMessage } from '../services/api.js';
import { AUTH_IMAGE } from '../utils/images.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Register() {
  const { register, isAuthenticated } = useAuth();

  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/events" replace />;
  }

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function validate() {
    const nextErrors = {};

    if (!form.name.trim()) {
      nextErrors.name = 'Name is required';
    }

    if (!form.email.trim()) {
      nextErrors.email = 'Email is required';
    } else if (!EMAIL_PATTERN.test(form.email.trim())) {
      nextErrors.email = 'Enter a valid email address';
    }

    if (!form.password) {
      nextErrors.password = 'Password is required';
    } else if (form.password.length < 8) {
      nextErrors.password = 'Use at least 8 characters';
    } else if (!/[A-Za-z]/.test(form.password) || !/[0-9]/.test(form.password)) {
      nextErrors.password = 'Use at least one letter and one number';
    }

    if (!form.confirmPassword) {
      nextErrors.confirmPassword = 'Confirm your password';
    } else if (form.confirmPassword !== form.password) {
      nextErrors.confirmPassword = 'Passwords do not match';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setFormError('');

    if (!validate()) {
      return;
    }

    setSubmitting(true);

    try {
      // The backend always creates a normal user. There is no role field here.
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      });
    } catch (error) {
      setFormError(getErrorMessage(error, 'Could not create your account'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mx-auto max-w-4xl overflow-hidden">
      <div className="grid overflow-hidden rounded-xl border border-line bg-surface lg:grid-cols-[1fr_0.85fr]">
        <div className="px-6 py-10 sm:px-10 sm:py-12">
          <p className="eyebrow">New members</p>
          <h1 className="mt-2 font-display text-4xl text-ink">Create your account</h1>
          <p className="mt-3 max-w-sm text-sm leading-6 text-muted">
            Book seats for concerts, conferences, sport and theatre.
          </p>

          <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-4">
            <Alert type="error">{formError}</Alert>

            <Field
              label="Name"
              name="name"
              autoComplete="name"
              value={form.name}
              onChange={(event) => update('name', event.target.value)}
              error={errors.name}
            />

            <Field
              label="Email"
              type="email"
              name="email"
              autoComplete="email"
              value={form.email}
              onChange={(event) => update('email', event.target.value)}
              error={errors.email}
            />

            <Field
              label="Password"
              type="password"
              name="password"
              autoComplete="new-password"
              value={form.password}
              onChange={(event) => update('password', event.target.value)}
              error={errors.password}
              hint="At least 8 characters, with one letter and one number."
            />

            <Field
              label="Confirm password"
              type="password"
              name="confirmPassword"
              autoComplete="new-password"
              value={form.confirmPassword}
              onChange={(event) => update('confirmPassword', event.target.value)}
              error={errors.confirmPassword}
            />

            <Button type="submit" size="lg" className="w-full" loading={submitting}>
              Create account
            </Button>
          </form>

          <p className="mt-6 border-t border-line pt-5 text-sm text-muted">
            Already registered?{' '}
            <Link to="/login" className="font-semibold text-brass hover:text-brass-dark">
              Sign in
            </Link>
          </p>
        </div>

        <aside className="relative hidden min-h-[420px] bg-[#e9e4d8] lg:block">
          <img src={AUTH_IMAGE} alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-ink/10 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-8 text-white">
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-white/70">
              The ticket office
            </p>
            <p className="mt-2 font-display text-2xl leading-snug">
              Your reservations, seat counts and cancellations in one considered account.
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
}
