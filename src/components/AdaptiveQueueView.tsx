import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Cpu,
  Flame,
  Pin,
  Radar,
  ShieldCheck,
  Sliders,
  Trash2,
} from 'lucide-react';
import {
  getStoreScanState,
  MAX_PINNED_SCOPES,
  normalizePools,
} from '../engine/simulation';
import {
  AccountGuardrail,
  DatastoreItem,
  Day1Metrics,
  PinnedScope,
  PoolAllocation,
  WorkerPool,
} from '../types/cyera';
import { EngineTile } from './CyeraIcons';

interface AdaptiveQueueViewProps {
  metrics: Day1Metrics;
  pools: PoolAllocation;
  onChangePools: (next: PoolAllocation) => void;
  pinnedScopes: PinnedScope[];
  onRemovePin: (id: string) => void;
  onOpenPinModal: () => void;
  canaryPromoted: boolean;
  onTriggerCanaryPromotion: () => void;
  datastores: DatastoreItem[];
  onSelectStore: (store: DatastoreItem) => void;
  guardrails: AccountGuardrail[];
  onUpdateGuardrail: (id: string, patch: Partial<AccountGuardrail>) => void;
}

export function AdaptiveQueueView({
  metrics,
  pools,
  onChangePools,
  pinnedScopes,
  onRemovePin,
  onOpenPinModal,
  canaryPromoted,
  onTriggerCanaryPromotion,
  datastores,
  onSelectStore,
  guardrails,
  onUpdateGuardrail,
}: AdaptiveQueueViewProps) {
  const [poolFilter, setPoolFilter] = useState<'all' | WorkerPool>('all');

  const handleSlider = (pool: WorkerPool, value: number) => {
    onChangePools(normalizePools(pool, value, pools));
  };

  const applyPreset = (preset: PoolAllocation) => {
    onChangePools(preset);
  };

  const queuedStores = datastores
    .map((store) => ({
      store,
      scan: getStoreScanState(store, metrics.hour, pools, pinnedScopes, canaryPromoted),
    }))
    .filter(({ scan }) => poolFilter === 'all' || scan.effectivePool === poolFilter)
    .sort((a, b) => {
      // Override & promoted stores rise to the top, then exposure score
      const rank = (p: WorkerPool) => (p === 'override' ? 3 : p === 'exploitation' ? 2 : 1);
      if (rank(b.scan.effectivePool) !== rank(a.scan.effectivePool)) {
        return rank(b.scan.effectivePool) - rank(a.scan.effectivePool);
      }
      return b.store.exposureScore - a.store.exposureScore;
    });

  return (
    <div className="space-y-6">
      {/* 85 / 10 / 5 Worker Allocation Model (Slide 9) */}
      <section className="bg-white border border-[#E5E7EB] rounded-xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-[16px] font-semibold text-[#111827]">
              85 / 10 / 5 Adaptive Worker Allocation
            </h2>
            <p className="text-[12.5px] text-[#6B7280] mt-0.5">
              Tune capacity across blast-radius micro-sampling, blind-spot canaries, and pinned fast lanes
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => applyPreset({ exploitation: 85, exploration: 10, override: 5 })}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-medium border transition-colors whitespace-nowrap ${
                pools.exploitation === 85 && pools.exploration === 10 && pools.override === 5
                  ? 'bg-[#F5F3FF] border-[#C4B5FD] text-[#5B21B6]'
                  : 'bg-white border-[#E5E7EB] text-[#374151] hover:bg-[#F9FAFB]'
              }`}
            >
              Adaptive Hybrid (85/10/5)
            </button>
            <button
              type="button"
              onClick={() => applyPreset({ exploitation: 100, exploration: 0, override: 0 })}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-medium border transition-colors whitespace-nowrap ${
                pools.exploitation === 100 && pools.exploration === 0
                  ? 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
                  : 'bg-white border-[#E5E7EB] text-[#374151] hover:bg-[#F9FAFB]'
              }`}
            >
              100% Greedy Risk-First
            </button>
            <button
              type="button"
              onClick={() => applyPreset({ exploitation: 70, exploration: 25, override: 5 })}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-medium border transition-colors whitespace-nowrap ${
                pools.exploration === 25
                  ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#047857]'
                  : 'bg-white border-[#E5E7EB] text-[#374151] hover:bg-[#F9FAFB]'
              }`}
            >
              Blind-Spot Hunt (70/25/5)
            </button>
          </div>
        </div>

        {/* Visual Split Bar matching Slide 9 */}
        <div className="h-9 w-full rounded-xl overflow-hidden flex border border-[#E5E7EB] mb-5 font-mono text-[12px] font-semibold">
          {pools.exploitation > 0 && (
            <div
              className="bg-[#16072B] text-white flex items-center px-3 transition-all duration-200 overflow-hidden whitespace-nowrap"
              style={{ width: `${pools.exploitation}%` }}
            >
              {pools.exploitation}% Exploitation · Blast-Radius Micro-Sampling
            </div>
          )}
          {pools.exploration > 0 && (
            <div
              className="bg-[#7C3AED] text-white flex items-center justify-center px-2 transition-all duration-200 overflow-hidden whitespace-nowrap"
              style={{ width: `${pools.exploration}%` }}
            >
              {pools.exploration}%
            </div>
          )}
          {pools.override > 0 && (
            <div
              className="bg-[#A3E635] text-[#14532D] flex items-center justify-center px-2 transition-all duration-200 overflow-hidden whitespace-nowrap"
              style={{ width: `${pools.override}%` }}
            >
              {pools.override}%
            </div>
          )}
        </div>

        {/* Interactive Sliders */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl border border-[#E5E7EB] bg-[#FAFAFB]">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[13px] font-semibold text-[#111827] flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-[#DC2626]" />
                Exploitation Pool
              </span>
              <span className="font-mono tabular-nums text-[14px] font-semibold text-[#111827]">
                {pools.exploitation}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={pools.exploitation}
              onChange={(e) => handleSlider('exploitation', Number(e.target.value))}
              aria-label="Exploitation pool percentage"
              className="w-full accent-[#16072B] cursor-pointer"
            />
            <p className="text-[12px] text-[#6B7280] mt-1.5">
              Targets highest Exposure Score cohorts to confirm toxic combinations fast.
            </p>
          </div>

          <div className="p-4 rounded-xl border border-[#E5E7EB] bg-[#FAFAFB]">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[13px] font-semibold text-[#111827] flex items-center gap-1.5">
                <Radar className="w-4 h-4 text-[#7C3AED]" />
                Exploration Canaries
              </span>
              <span className="font-mono tabular-nums text-[14px] font-semibold text-[#6D28D9]">
                {pools.exploration}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={50}
              value={pools.exploration}
              onChange={(e) => handleSlider('exploration', Number(e.target.value))}
              aria-label="Exploration canary pool percentage"
              className="w-full accent-[#7C3AED] cursor-pointer"
            />
            <p className="text-[12px] text-[#6B7280] mt-1.5">
              Probes private &amp; untagged cohorts; narrows residual bound to ±{metrics.residualBoundPct}%.
            </p>
          </div>

          <div className="p-4 rounded-xl border border-[#E5E7EB] bg-[#FAFAFB]">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[13px] font-semibold text-[#111827] flex items-center gap-1.5">
                <Pin className="w-4 h-4 text-[#059669]" />
                Human Override Lane
              </span>
              <span className="font-mono tabular-nums text-[14px] font-semibold text-[#059669]">
                {pools.override}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={30}
              value={pools.override}
              onChange={(e) => handleSlider('override', Number(e.target.value))}
              aria-label="Human override pool percentage"
              className="w-full accent-[#059669] cursor-pointer"
            />
            <p className="text-[12px] text-[#6B7280] mt-1.5">
              Dedicated zero-starvation SLA for CISO-pinned M&amp;A and compliance scopes.
            </p>
          </div>
        </div>

        {/* Canary Closed-Loop Trigger Banner */}
        <div className="mt-4 pt-4 border-t border-[#F3F4F6] flex flex-wrap items-center justify-between gap-4">
          <div className="text-[13px] text-[#374151]">
            <span className="font-semibold text-[#111827]">Closed-Loop Canary Promotion: </span>
            {canaryPromoted
              ? 'Active — `dev-telemetry-staging-09` canary hit promoted 14 sibling Terraform stores (`iam:role/tf-app-worker`) into the 85% priority queue.'
              : 'Test what happens when the 10% Exploration Pool detects unmasked SSNs inside a mislabeled "dev" bucket.'}
          </div>
          <button
            type="button"
            onClick={onTriggerCanaryPromotion}
            disabled={canaryPromoted || pools.exploration === 0}
            className={`px-3.5 py-2 rounded-lg text-[12.5px] font-medium transition-colors whitespace-nowrap shrink-0 ${
              canaryPromoted
                ? 'bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0] cursor-default'
                : pools.exploration === 0
                ? 'bg-[#F3F4F6] text-[#9CA3AF] border border-[#E5E7EB] cursor-not-allowed'
                : 'bg-[#F5F3FF] hover:bg-[#EDE9FE] text-[#5B21B6] border border-[#DDD6FE]'
            }`}
          >
            {canaryPromoted ? 'Canary Sibling Cohort Promoted' : 'Simulate Canary Hit & Promote Cohort'}
          </button>
        </div>
      </section>

      {/* Explainable Live Priority Queue (Slide 13) */}
      <section className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#F3F4F6] flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-[15px] font-semibold text-[#111827]">
              Explainable Adaptive Queue
            </h2>
            <p className="text-[12.5px] text-[#6B7280] mt-0.5">
              Zero black-box scoring — every store shows its priority driver, worker pool, and verification depth
            </p>
          </div>

          <div className="flex items-center gap-1 bg-[#F3F4F6] p-1 rounded-lg border border-[#E5E7EB]">
            {(
              [
                ['all', 'All Pools'],
                ['exploitation', '85% Exploitation'],
                ['exploration', '10% Canary'],
                ['override', '5% Pinned'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setPoolFilter(key)}
                className={`px-2.5 py-1 rounded-md text-[12px] font-medium whitespace-nowrap transition-colors ${
                  poolFilter === key
                    ? 'bg-white text-[#111827] shadow-xs'
                    : 'text-[#6B7280] hover:text-[#111827]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#F3F4F6] text-[12px] font-medium text-[#6B7280]">
                <th className="py-3 px-5">Datastore</th>
                <th className="py-3 px-4">Priority Driver</th>
                <th className="py-3 px-4">Worker Pool</th>
                <th className="py-3 px-4">Exposure</th>
                <th className="py-3 px-4">Verification Depth</th>
                <th className="py-3 px-5 text-right">Evidence</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F4F6] text-[13px]">
              {queuedStores.map(({ store, scan }) => (
                <tr
                  key={store.id}
                  onClick={() => onSelectStore(store)}
                  className="hover:bg-[#F9FAFB] cursor-pointer transition-colors"
                >
                  <td className="py-3.5 px-5">
                    <div className="flex items-center gap-3">
                      <EngineTile engine={store.engine} />
                      <div>
                        <div className="font-medium text-[#111827]">{store.name}</div>
                        <div className="text-[12px] text-[#6B7280]">
                          {store.businessUnit} · {store.sizeLabel}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-block text-[11.5px] font-medium px-2.5 py-1 rounded-md border whitespace-nowrap ${
                        store.driver === 'Canary Promotion'
                          ? 'bg-[#F5F3FF] text-[#6D28D9] border-[#DDD6FE]'
                          : store.driver === 'Pinned by CISO'
                          ? 'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0]'
                          : store.driver === 'Mega-Store Fairness Cap'
                          ? 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]'
                          : 'bg-[#F9FAFB] text-[#374151] border-[#E5E7EB]'
                      }`}
                    >
                      {store.driver}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="text-[12.5px] font-mono text-[#374151]">
                      {scan.effectivePool === 'override'
                        ? '5% Override'
                        : scan.effectivePool === 'exploration'
                        ? '10% Canary'
                        : '85% Exploit'}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-mono tabular-nums font-semibold text-[#111827]">
                    {store.exposureScore}/100
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`inline-block text-[11.5px] font-medium px-2 py-0.5 rounded whitespace-nowrap ${
                        scan.method === 'Full-Depth Verified'
                          ? 'bg-[#ECFDF5] text-[#059669]'
                          : scan.method === 'Micro-Sampled'
                          ? 'bg-[#EFF6FF] text-[#1D4ED8]'
                          : 'bg-[#F3F4F6] text-[#4B5563]'
                      }`}
                    >
                      {scan.method}
                    </span>
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#6D28D9]">
                      Inspect
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Bottom Split: Pinned Scopes (5% Lane) + Per-Account API Rate Guardrails */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Pinned Scopes */}
        <section className="bg-white border border-[#E5E7EB] rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-[14.5px] font-semibold text-[#111827]">
                Active Pinned Scopes ({pinnedScopes.length}/{MAX_PINNED_SCOPES} Quota)
              </h3>
              <p className="text-[12px] text-[#6B7280]">
                Role-based quota prevents teams from flooding the 5% fast lane
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenPinModal}
              className="px-3 py-1.5 rounded-lg border border-[#E5E7EB] hover:bg-[#F9FAFB] text-[12px] font-medium text-[#111827] whitespace-nowrap"
            >
              Add Pin
            </button>
          </div>

          <div className="space-y-2.5">
            {pinnedScopes.map((pin) => (
              <div
                key={pin.id}
                className="p-3 rounded-lg border border-[#E5E7EB] bg-[#FAFAFB] flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold text-[#111827] truncate">
                    {pin.name}
                  </div>
                  <div className="text-[12px] text-[#6B7280] mt-0.5">
                    {pin.pinnedBy} · <span className="font-mono">{pin.targetFilter}</span> · ETA{' '}
                    {pin.etaHours}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onRemovePin(pin.id)}
                  aria-label={`Unpin ${pin.name}`}
                  className="p-1.5 rounded-md text-[#6B7280] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition-colors shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Per-Account API Rate-Limit & DB Guardrails */}
        <section className="bg-white border border-[#E5E7EB] rounded-xl p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-[14.5px] font-semibold text-[#111827] flex items-center gap-1.5">
                <Sliders className="w-4 h-4 text-[#6D28D9]" />
                Per-Account Rate-Limit &amp; DB Guardrails
              </h3>
              <p className="text-[12px] text-[#6B7280]">
                Prevent cloud API throttling and production database IOPS contention
              </p>
            </div>
            <ShieldCheck className="w-4 h-4 text-[#059669]" />
          </div>

          <div className="space-y-3">
            {guardrails.map((acc) => (
              <div
                key={acc.id}
                className="p-3 rounded-lg border border-[#E5E7EB] flex flex-col gap-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium text-[#111827] truncate font-mono">
                      {acc.accountName}
                    </div>
                    <div className="text-[11.5px] text-[#6B7280]">
                      {acc.storesCount.toLocaleString()} stores · Latency back-off{' '}
                      {acc.latencyBackoffMs}ms
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateGuardrail(acc.id, { readReplicaOnly: !acc.readReplicaOnly })
                      }
                      className={`px-2 py-1 rounded text-[11px] font-medium border whitespace-nowrap ${
                        acc.readReplicaOnly
                          ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#047857]'
                          : 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
                      }`}
                    >
                      {acc.readReplicaOnly ? 'Read-Replica Only' : 'Primary Allowed'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateGuardrail(acc.id, { paused: !acc.paused })}
                      className={`px-2 py-1 rounded text-[11px] font-medium border whitespace-nowrap ${
                        acc.paused
                          ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]'
                          : 'bg-white border-[#E5E7EB] text-[#374151] hover:bg-[#F9FAFB]'
                      }`}
                    >
                      {acc.paused ? 'Paused' : 'Pause'}
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Cpu className="w-3.5 h-3.5 text-[#6B7280] shrink-0" />
                  <input
                    type="range"
                    min={50}
                    max={600}
                    step={10}
                    disabled={acc.paused}
                    value={acc.maxRequestsPerSec}
                    onChange={(e) =>
                      onUpdateGuardrail(acc.id, {
                        maxRequestsPerSec: Number(e.target.value),
                      })
                    }
                    aria-label={`API rate limit for ${acc.accountName}`}
                    className="flex-1 accent-[#6D28D9] cursor-pointer"
                  />
                  <span className="text-[12px] font-mono tabular-nums text-[#374151] w-20 text-right">
                    {acc.paused ? '0 req/s' : `${acc.maxRequestsPerSec} req/s`}
                  </span>
                </div>
              </div>
            ))}
          </div>
          {guardrails.some((g) => !g.readReplicaOnly) && (
            <div className="mt-3 text-[12px] text-[#B45309] flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              Warning: Scanning primary DB instances directly increases production latency risk.
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
