import React, { useEffect, useState, useCallback } from 'react';
import { Lock, Phone, MapPin, CalendarClock, StickyNote, Gift, ExternalLink, CheckCircle2 } from 'lucide-react';
import { Header } from '../components/Header';
import { AddressListFields, emptyAddress } from '../components/AddressListFields';
import { apiRequest } from '../lib/api';

function getInitials(name) {
  return String(name || '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');
}

export function DashboardPage({ onSessionInvalid }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Editable delivery state
  const [phone, setPhone] = useState('');
  const [altPhone, setAltPhone] = useState('');
  const [addresses, setAddresses] = useState([emptyAddress(0)]);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [saveError, setSaveError] = useState('');
  const [initializedForm, setInitializedForm] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      const res = await apiRequest('/api/circle/dashboard', { auth: true });
      setData(res);
      setError('');
      if (!initializedForm && res.me) {
        setPhone(res.me.phone || '');
        setAltPhone(res.me.altPhone || '');
        setAddresses(
          res.me.addresses && res.me.addresses.length > 0
            ? res.me.addresses
            : [emptyAddress(0)]
        );
        setInitializedForm(true);
      }
    } catch (err) {
      if (err.status === 401) {
        onSessionInvalid();
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  }, [initializedForm, onSessionInvalid]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  // Auto-poll every 5 seconds while waiting for all 7 friends
  useEffect(() => {
    if (!data || data.isDrawn) return undefined;
    const timer = setInterval(loadDashboard, 5000);
    return () => clearInterval(timer);
  }, [data, loadDashboard]);

  const handleSaveDelivery = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaveMessage('');
    setSaveError('');
    try {
      await apiRequest('/api/profile/delivery', {
        method: 'PUT',
        auth: true,
        body: { phone, altPhone, addresses },
      });
      setSaveMessage('Your delivery details have been saved!');
      await loadDashboard();
    } catch (err) {
      setSaveError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen">
        <Header />
        <div className="mx-auto max-w-5xl px-4 py-16 text-center text-[#5C524B]">
          Loading your Secret Santa circle...
        </div>
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="min-h-screen">
        <Header />
        <div className="mx-auto max-w-md px-4 py-12">
          <div className="santa-card rounded-3xl p-6 text-center text-sm text-[#A61B1B]">
            {error}
          </div>
        </div>
      </div>
    );
  }

  const { joinedCount, totalNeeded, isDrawn, me, circleMembers, assignment } = data;
  const remaining = Math.max(0, totalNeeded - joinedCount);
  const progressPct = Math.min(100, Math.round((joinedCount / totalNeeded) * 100));

  return (
    <div className="min-h-screen pb-16">
      {/* No logout button as requested */}
      <Header />

      <main className="mx-auto max-w-5xl px-4 pt-4 sm:px-6 lg:pt-8">
        <div className="mb-7">
          <h1 className="font-serif-display text-3xl font-bold text-[#231915] sm:text-4xl">
            Hello, {me.name}
          </h1>
          <p className="mt-1.5 text-base text-[#5C524B]">
            {isDrawn
              ? 'The draw is complete! Here is the friend you are gifting.'
              : `Waiting for ${remaining} more ${remaining === 1 ? 'friend' : 'friends'} before the draw.`}
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left Column: Assignment Reveal or Progress + Circle */}
          <div className="space-y-6 lg:col-span-6">
            {isDrawn && assignment ? (
              <section className="santa-card rounded-3xl border-2 border-[#C81E2B]/25 p-6 sm:p-7">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#C81E2B] text-white shadow-sm">
                    <Gift className="h-5 w-5" />
                  </span>
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-[#C81E2B]">
                      Your Secret Santa Match
                    </span>
                    <h2 className="font-serif-display text-2xl font-bold text-[#231915]">
                      {assignment.name}
                    </h2>
                  </div>
                </div>

                <p className="mt-3 text-xs text-[#6E6259]">
                  Only you can see this assignment. Keep it secret until the gift arrives!
                </p>

                <div className="mt-5 space-y-3 rounded-2xl bg-[#F5EFE6]/80 p-4 text-sm">
                  <div className="flex items-center gap-2.5">
                    <Phone className="h-4 w-4 shrink-0 text-[#C81E2B]" />
                    <span className="font-medium text-[#231915]">Phone:</span>
                    <a
                      href={`tel:${assignment.phone}`}
                      className="font-semibold text-[#C81E2B] underline-offset-2 hover:underline"
                    >
                      {assignment.phone}
                    </a>
                  </div>

                  {assignment.altPhone && (
                    <div className="flex items-center gap-2.5">
                      <Phone className="h-4 w-4 shrink-0 text-[#8C7B6E]" />
                      <span className="font-medium text-[#231915]">Alt Phone:</span>
                      <a
                        href={`tel:${assignment.altPhone}`}
                        className="font-semibold text-[#231915] underline-offset-2 hover:underline"
                      >
                        {assignment.altPhone}
                      </a>
                    </div>
                  )}
                </div>

                <div className="mt-5 space-y-3">
                  <h3 className="text-sm font-semibold text-[#231915]">
                    Delivery Locations ({assignment.addresses?.length || 0})
                  </h3>

                  {(assignment.addresses || []).map((addr, idx) => (
                    <div
                      key={idx}
                      className="space-y-2 rounded-2xl border border-[#EAE0D3] bg-[#FFFDF9] p-4 text-sm"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[#231915]">
                          <MapPin className="h-4 w-4 text-[#C81E2B]" />
                          {addr.label || `Address ${idx + 1}`}
                        </span>
                        {addr.locationLink && (
                          <a
                            href={addr.locationLink}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-full bg-[#F6E8BA] px-3 py-1 text-xs font-semibold text-[#6E5620] hover:opacity-90"
                          >
                            Open Map <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>

                      <p className="whitespace-pre-line text-[#5C524B]">{addr.address}</p>

                      {addr.preferredDateTime && (
                        <div className="flex items-start gap-2 pt-1 text-xs text-[#5C524B]">
                          <CalendarClock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#1D6B3C]" />
                          <span>
                            <strong>Preferred time:</strong> {addr.preferredDateTime}
                          </span>
                        </div>
                      )}

                      {addr.notes && (
                        <div className="flex items-start gap-2 text-xs text-[#5C524B]">
                          <StickyNote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8C7B6E]" />
                          <span>
                            <strong>Notes:</strong> {addr.notes}
                          </span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            ) : (
              <section className="santa-card rounded-3xl p-6 sm:p-7">
                <h2 className="font-serif-display text-2xl font-bold text-[#231915]">
                  {joinedCount} of {totalNeeded} friends are in
                </h2>

                <div className="mt-4 h-3.5 w-full overflow-hidden rounded-full bg-[#EFE7DC]">
                  <div
                    className="santa-gradient-btn h-full rounded-full transition-all duration-500"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>

                <p className="mt-4 text-sm leading-relaxed text-[#5C524B]">
                  As soon as the seventh friend registers, everyone is given one friend to gift.
                  This page updates by itself, so you can leave it open.
                </p>
              </section>
            )}

            {/* The Circle */}
            <section className="santa-card rounded-3xl p-6 sm:p-7">
              <h2 className="font-serif-display text-2xl font-bold text-[#231915]">
                The circle
              </h2>

              <div className="mt-4 space-y-3">
                {circleMembers.map((member) => (
                  <div
                    key={member.id}
                    className="flex items-center justify-between rounded-2xl bg-[#F5EFE6] px-4 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#C81E2B] text-xs font-bold text-white">
                        {getInitials(member.name)}
                      </span>
                      <span className="font-medium text-[#231915]">{member.name}</span>
                    </div>

                    {member.isMe && (
                      <span className="rounded-full bg-[#F6E8BA] px-3 py-1 text-xs font-semibold text-[#6E5620]">
                        You
                      </span>
                    )}
                  </div>
                ))}

                {Array.from({ length: remaining }, (_, idx) => (
                  <div
                    key={`wait-${idx}`}
                    className="flex items-center gap-3 rounded-2xl border border-dashed border-[#DFD5C8] px-4 py-3"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-full border border-dashed border-[#D6C9B8] text-sm font-medium text-[#8C7B6E]">
                      ?
                    </span>
                    <span className="text-sm text-[#8C7B6E]">Waiting for a friend</span>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Right Column: Editable My Delivery Details */}
          <section className="santa-card rounded-3xl p-6 sm:p-7 lg:col-span-6">
            <h2 className="font-serif-display text-2xl font-bold text-[#231915]">
              My delivery details
            </h2>
            <p className="mt-1.5 flex items-center gap-1.5 text-sm text-[#5C524B]">
              <Lock className="h-4 w-4 text-[#8C7B6E]" />
              Only your Secret Santa can see these.
            </p>

            <form onSubmit={handleSaveDelivery} className="mt-6 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-semibold text-[#231915]">
                    Phone number
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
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
                    placeholder="Optional"
                    className="santa-input w-full rounded-2xl px-4 py-3 text-sm"
                  />
                </div>
              </div>

              <AddressListFields addresses={addresses} onChange={setAddresses} />

              {saveError && (
                <div className="rounded-2xl border border-[#F2C6C6] bg-[#FDF2F2] px-4 py-3 text-sm text-[#A61B1B]">
                  {saveError}
                </div>
              )}

              {saveMessage && (
                <div className="flex items-center gap-2 rounded-2xl border border-[#BCE0C9] bg-[#E3F2E8] px-4 py-3 text-sm text-[#1D6B3C]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  {saveMessage}
                </div>
              )}

              <button
                type="submit"
                disabled={saving}
                className="santa-gradient-btn w-full rounded-full py-3.5 text-base font-semibold text-white shadow-md transition disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save my details'}
              </button>
            </form>
          </section>
        </div>
      </main>
    </div>
  );
}
