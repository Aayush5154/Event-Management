import { useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';

import Alert from '../components/Alert.jsx';
import Button from '../components/Button.jsx';
import Field from '../components/Field.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { getErrorMessage } from '../services/api.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Login() {
  const { login, isAuthenticated } = useAuth();
  const location = useLocation();
  const redirectTo = location.state?.from || '/events';

  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={redirectTo} replace />;
  }

  function update(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function validate() {
    const nextErrors = {};

    if (!form.email.trim()) {
      nextErrors.email = 'Email is required';
    } else if (!EMAIL_PATTERN.test(form.email.trim())) {
      nextErrors.email = 'Enter a valid email address';
    }

    if (!form.password) {
      nextErrors.password = 'Password is required';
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
      await login({ email: form.email.trim(), password: form.password });
    } catch (error) {
      setFormError(getErrorMessage(error, 'Invalid email or password'));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="mx-auto max-w-md py-6">
      <div className="mb-6 text-center">
        <h1 className="font-display text-3xl text-white">Welcome back</h1>
        <p className="mt-2 text-sm text-slate-400">Sign in to book tickets and manage your seats.</p>
      </div>

      <form onSubmit={handleSubmit} noValidate className="card space-y-4 p-6">
        <Alert type="error">{formError}</Alert>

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
          autoComplete="current-password"
          value={form.password}
          onChange={(event) => update('password', event.target.value)}
          error={errors.password}
        />

        <Button type="submit" size="lg" className="w-full" loading={submitting}>
          Sign in
        </Button>

        <p className="text-center text-sm text-slate-400">
          New here?{' '}
          <Link to="/register" className="font-semibold text-gold-300 hover:text-gold-400">
            Create an account
          </Link>
        </p>
      </form>
    </section>
  );
}
