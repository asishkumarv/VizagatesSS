import React, { useState } from 'react';
import { Gift, ArrowLeft } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { AddressListFields, emptyAddress } from '../components/AddressListFields';

export function AuthPage({
  initialTab = 'register',
  joinedCount,
  totalNeeded,
  onSuccess,
  onBack,
}) {
  const isFull = joinedCount >= totalNeeded;
  const [tab, setTab] = useState(isFull ? 'login' : initialTab);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Register state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [altPhone, setAltPhone] = useState('');
  const [pin, setPin] = useState('');
  const [addresses, setAddresses] = useState([emptyAddress(0)]);

  // Login state
  const [emailOrPhone, setEmailOrPhone] = useState('');
  const [loginPin, setLoginPin] = useState('');

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest('/api/auth/register', {
        method: 'POST',
        body: { name, email, phone, altPhone, pin, addresses },
      });
      onSuccess(res.token);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: { emailOrPhone, pin: loginPin },
      });
      onSuccess(res.token);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-lg">
        <button
          type="button"
          onClick={onBack}
          className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-[#5C524B] hover:text-[#231915]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </button>

        <div className="flex flex-col items-center text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#C81E2B] text-white shadow-sm">
            <Gift className="h-6 w-6" />
          </span>
          <h1 className="mt-3 font-serif-display text-2xl font-bold text-[#231915]">
            Vizagates Secret Santa Game
          </h1>
        </div>

        <div className="santa-card mt-6 rounded-3xl p-6 sm:p-8">
          {/* Segmented Toggle */}
          <div className="grid grid-cols-2 rounded-full bg-[#EFE7DC] p-1">
            <button
              type="button"
              onClick={() => {
                setError('');
                setTab('register');
              }}
              className={`rounded-full py-2.5 text-sm font-semibold transition ${
                tab === 'register'
                  ? 'bg-white text-[#231915] shadow-xs'
                  : 'text-[#5C524B] hover:text-[#231915]'
              }`}
            >
              Register
            </button>
            <button
              type="button"
              onClick={() => {
                setError('');
                setTab('login');
              }}
              className={`rounded-full py-2.5 text-sm font-semibold transition ${
                tab === 'login'
                  ? 'bg-white text-[#231915] shadow-xs'
                  : 'text-[#5C524B] hover:text-[#231915]'
              }`}
            >
              Sign in
            </button>
          </div>

          {error && (
            <div className="mt-5 rounded-2xl border border-[#F2C6C6] bg-[#FDF2F2] px-4 py-3 text-sm text-[#A61B1B]">
              {error}
            </div>
          )}

          {tab === 'register' ? (
            <form onSubmit={handleRegister} className="mt-6 space-y-4">
              <div>
                <h2 className="font-serif-display text-2xl font-bold text-[#231915]">
                  Join the circle
                </h2>
                <p className="mt-1 text-sm text-[#5C524B]">
                  {joinedCount} of {totalNeeded} places are taken.
                </p>
              </div>

              {isFull ? (
                <div className="rounded-2xl bg-[#F6E8BA]/60 p-4 text-sm text-[#6E5620]">
                  All 7 places are already taken! Please switch to <strong>Sign in</strong> to
                  view your Secret Santa match.
                </div>
              ) : (
                <>
                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-[#231915]">
                      Your name
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Full name"
                      className="santa-input w-full rounded-2xl px-4 py-3 text-sm"
                      required
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-[#231915]">
                      Email
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="santa-input w-full rounded-2xl px-4 py-3 text-sm"
                      required
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-sm font-semibold text-[#231915]">
                        Phone number
                      </label>
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="9876543210"
                        className="santa-input w-full rounded-2xl px-4 py-3 text-sm"
                        required
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-sm font-semibold text-[#231915]">
                        Alternative phone
                      </label>
                      <input
                        type="tel"
                        value={altPhone}
                        onChange={(e) => setAltPhone(e.target.value)}
                        placeholder="Optional backup number"
                        className="santa-input w-full rounded-2xl px-4 py-3 text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-semibold text-[#231915]">
                      4-digit PIN
                    </label>
                    <input
                      type="password"
                      inputMode="numeric"
                      pattern="\d{4}"
                      maxLength={4}
                      value={pin}
                      onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder="4 digits (e.g. 1234)"
                      className="santa-input w-full rounded-2xl px-4 py-3 text-sm tracking-widest"
                      required
                    />
                    <p className="mt-1.5 text-xs text-[#6E6259]">
                      Remember it: you will need it if you ever have to sign in again.
                    </p>
                  </div>

                  <div className="border-t border-[#EFE7DC] pt-4">
                    <AddressListFields addresses={addresses} onChange={setAddresses} />
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="santa-gradient-btn mt-2 w-full rounded-full py-3.5 text-base font-semibold text-white shadow-md transition disabled:opacity-60"
                  >
                    {loading ? 'Creating account...' : 'Create my account'}
                  </button>
                </>
              )}
            </form>
          ) : (
            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <h2 className="font-serif-display text-2xl font-bold text-[#231915]">
                  Welcome back
                </h2>
                <p className="mt-1 text-sm text-[#5C524B]">
                  Sign in with your email or phone number and 4-digit PIN.
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-[#231915]">
                  Email or phone number
                </label>
                <input
                  type="text"
                  value={emailOrPhone}
                  onChange={(e) => setEmailOrPhone(e.target.value)}
                  placeholder="you@example.com or 9876543210"
                  className="santa-input w-full rounded-2xl px-4 py-3 text-sm"
                  required
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-semibold text-[#231915]">
                  4-digit PIN
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  pattern="\d{4}"
                  maxLength={4}
                  value={loginPin}
                  onChange={(e) => setLoginPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="••••"
                  className="santa-input w-full rounded-2xl px-4 py-3 text-sm tracking-widest"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="santa-gradient-btn w-full rounded-full py-3.5 text-base font-semibold text-white shadow-md transition disabled:opacity-60"
              >
                {loading ? 'Signing in...' : 'Sign in'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
