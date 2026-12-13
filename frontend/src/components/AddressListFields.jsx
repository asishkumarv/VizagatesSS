import React from 'react';
import { Plus, Trash2 } from 'lucide-react';

export function emptyAddress(index = 0) {
  return {
    label: index === 0 ? 'Home' : index === 1 ? 'Work' : 'Other',
    address: '',
    locationLink: '',
    preferredDateTime: '',
    notes: '',
  };
}

export function AddressListFields({ addresses, onChange }) {
  const updateField = (idx, field, value) => {
    const next = addresses.map((item, i) => (i === idx ? { ...item, [field]: value } : item));
    onChange(next);
  };

  const addAddress = () => {
    if (addresses.length >= 3) return;
    onChange([...addresses, emptyAddress(addresses.length)]);
  };

  const removeAddress = (idx) => {
    if (addresses.length <= 1) return;
    onChange(addresses.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <label className="text-sm font-semibold text-[#231915]">
          Addresses and location links (up to 3)
        </label>
      </div>

      {addresses.map((addr, idx) => (
        <div
          key={idx}
          className="space-y-3 rounded-2xl border border-[#EAE0D3] bg-[#F5EFE6]/70 p-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex-1">
              <label className="mb-1 block text-xs font-medium text-[#5C524B]">
                Name of place {idx === 0 ? '(Primary)' : `(${idx + 1})`}
              </label>
              <input
                type="text"
                value={addr.label}
                onChange={(e) => updateField(idx, 'label', e.target.value)}
                placeholder={idx === 0 ? 'Home' : 'Work / Hostel / Friend place'}
                className="santa-input w-full rounded-xl px-3.5 py-2.5 text-sm"
                required
              />
            </div>

            {addresses.length > 1 && (
              <button
                type="button"
                onClick={() => removeAddress(idx)}
                title="Remove address"
                className="mt-5 rounded-xl p-2 text-[#8C7B6E] transition hover:bg-[#EAE0D3] hover:text-[#C81E2B]"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#5C524B]">
              Address {idx === 0 && <span className="text-[#C81E2B]">*</span>}
            </label>
            <textarea
              rows={2}
              value={addr.address}
              onChange={(e) => updateField(idx, 'address', e.target.value)}
              placeholder="House no, street, landmark, area..."
              className="santa-input w-full rounded-xl px-3.5 py-2.5 text-sm"
              required={idx === 0}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#5C524B]">
              Google Maps location link
            </label>
            <input
              type="url"
              value={addr.locationLink}
              onChange={(e) => updateField(idx, 'locationLink', e.target.value)}
              placeholder="https://maps.app.goo.gl/..."
              className="santa-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#5C524B]">
              Preferred dates and times
            </label>
            <input
              type="text"
              value={addr.preferredDateTime}
              onChange={(e) => updateField(idx, 'preferredDateTime', e.target.value)}
              placeholder="24–26 Dec, evenings after 6 pm"
              className="santa-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[#5C524B]">
              Notes (optional)
            </label>
            <textarea
              rows={2}
              value={addr.notes}
              onChange={(e) => updateField(idx, 'notes', e.target.value)}
              placeholder="Ring the bell twice, leave with security..."
              className="santa-input w-full rounded-xl px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>
      ))}

      {addresses.length < 3 && (
        <button
          type="button"
          onClick={addAddress}
          className="inline-flex items-center gap-2 rounded-full border border-[#E5DBCE] bg-[#F5EFE6] px-4 py-2 text-sm font-semibold text-[#231915] transition hover:bg-[#ECE2D4]"
        >
          <Plus className="h-4 w-4" />
          Add another address ({addresses.length}/3)
        </button>
      )}
    </div>
  );
}
