import React, { useState } from 'react';
import { AlertTriangle, Pin, X } from 'lucide-react';
import { CANDIDATE_PIN_SCOPES } from '../data/seedData';
import { canAddPinnedScope, MAX_PINNED_SCOPES } from '../engine/simulation';
import { PinnedScope } from '../types/cyera';

interface PinScopeModalProps {
  open: boolean;
  pinnedScopes: PinnedScope[];
  onClose: () => void;
  onAddPin: (scope: PinnedScope, replaceFirstIfFull?: boolean) => void;
}

export function PinScopeModal({
  open,
  pinnedScopes,
  onClose,
  onAddPin,
}: PinScopeModalProps) {
  const [selectedId, setSelectedId] = useState<string>(CANDIDATE_PIN_SCOPES[0].id);
  const [cisoOverride, setCisoOverride] = useState(false);

  if (!open) return null;

  const available = CANDIDATE_PIN_SCOPES.filter(
    (c) => !pinnedScopes.some((p) => p.id === c.id)
  );
  const quotaCheck = canAddPinnedScope(pinnedScopes, cisoOverride);
  const chosen =
    available.find((a) => a.id === selectedId) || available[0] || null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chosen) return;
    if (!quotaCheck.allowed && !cisoOverride) return;
    onAddPin(
      { ...chosen, isCisoOverride: cisoOverride || chosen.isCisoOverride },
      !quotaCheck.allowed && cisoOverride
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Pin priority scope"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white border border-[#E5E7EB] rounded-2xl w-full max-w-[480px] shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#F3F4F6] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Pin className="w-4 h-4 text-[#6D28D9]" />
            <h2 className="text-[15px] font-semibold text-[#111827]">
              Pin Scope to 5% Fast Lane
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close pin modal"
            className="p-1 rounded-md text-[#6B7280] hover:bg-[#F3F4F6]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <p className="text-[13px] text-[#4B5563]">
            Elevate a strategic M&amp;A, crown-jewel, or compliance boundary into the reserved 5%
            Customer-Pinned lane ({pinnedScopes.length}/{MAX_PINNED_SCOPES} active quota used).
          </p>

          {available.length === 0 ? (
            <div className="p-4 rounded-xl bg-[#F9FAFB] border border-[#E5E7EB] text-[13px] text-[#6B7280]">
              All candidate scopes in this simulation are currently pinned.
            </div>
          ) : (
            <div className="space-y-2">
              {available.map((scope) => (
                <label
                  key={scope.id}
                  className={`block p-3.5 rounded-xl border cursor-pointer transition-colors ${
                    (chosen?.id || '') === scope.id
                      ? 'border-[#6D28D9] bg-[#F5F3FF]/50'
                      : 'border-[#E5E7EB] hover:bg-[#F9FAFB]'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <input
                      type="radio"
                      name="pinScope"
                      value={scope.id}
                      checked={(chosen?.id || '') === scope.id}
                      onChange={() => setSelectedId(scope.id)}
                      className="mt-1 accent-[#6D28D9]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-[13.5px] font-semibold text-[#111827]">
                        {scope.name}
                      </div>
                      <div className="text-[12px] text-[#6B7280] mt-0.5">
                        {scope.reason} · <span className="font-mono">{scope.targetFilter}</span> ·{' '}
                        {scope.storesAffected.toLocaleString()} stores
                      </div>
                    </div>
                  </div>
                </label>
              ))}
            </div>
          )}

          {!quotaCheck.allowed && (
            <div className="p-3.5 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-[12.5px] text-[#92400E] space-y-2">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
                <span>{quotaCheck.reason}</span>
              </div>
              <label className="flex items-center gap-2 font-medium text-[#78350F] cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={cisoOverride}
                  onChange={(e) => setCisoOverride(e.target.checked)}
                  className="accent-[#6D28D9]"
                />
                <span>Use CISO Override (replaces oldest non-CISO pin via FIFO aging)</span>
              </label>
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-[#E5E7EB] text-[13px] font-medium text-[#374151] hover:bg-[#F9FAFB]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!chosen || (!quotaCheck.allowed && !cisoOverride)}
              className="px-4 py-2 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] disabled:opacity-45 disabled:cursor-not-allowed text-white text-[13px] font-medium transition-colors"
            >
              Pin to 5% Fast Lane
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
