import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Eye,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { getStoreScanState, MAX_PINNED_SCOPES } from '../engine/simulation';
import {
  DatastoreItem,
  Day1Metrics,
  NavView,
  PinnedScope,
  PoolAllocation,
} from '../types/cyera';
import { CyeraWordmark, EngineTile } from './CyeraIcons';

interface CisoCommandCenterProps {
  metrics: Day1Metrics;
  pools: PoolAllocation;
  pinnedScopes: PinnedScope[];
  canaryPromoted: boolean;
  datastores: DatastoreItem[];
  ticketedIds: string[];
  remediatedIds: string[];
  onSelectStore: (store: DatastoreItem) => void;
  onNavigate: (nav: NavView) => void;
  onOpenPinModal: () => void;
}

export function CisoCommandCenter({
  metrics,
  pools,
  pinnedScopes,
  canaryPromoted,
  datastores,
  ticketedIds,
  remediatedIds,
  onSelectStore,
  onNavigate,
  onOpenPinModal,
}: CisoCommandCenterProps) {
  const storeStates = datastores.map((store) => ({
    store,
    scan: getStoreScanState(store, metrics.hour, pools, pinnedScopes, canaryPromoted),
  }));

  const verifiedToxicStores = storeStates.filter(
    ({ store, scan }) =>
      store.isToxic &&
      (scan.method === 'Micro-Sampled' || scan.method === 'Full-Depth Verified')
  );

  const predictedHotspots = storeStates.filter(
    ({ store, scan }) => store.exposureScore >= 70 && scan.method === 'Metadata-Only'
  );

  return (
    <div className="space-y-6">
      {/* Blind-Spot Warning when user breaks 85/10/5 balance */}
      {metrics.blindSpotWarning && (
        <div
          role="alert"
          className="rounded-xl border border-[#FCD34D] bg-[#FFFBEB] px-4 py-3 flex items-start gap-3 text-[13px] text-[#92400E]"
        >
          <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="font-semibold">Calibration Alert: </span>
            {metrics.blindSpotWarning}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('queue')}
            className="text-[12.5px] font-semibold text-[#78350F] underline underline-offset-2 whitespace-nowrap shrink-0"
          >
            Adjust 85/10/5 Split
          </button>
        </div>
      )}

      {/* Signature Cyera Dark-Plum Live Posture Hero Card (from Slide 12) */}
      <section
        aria-label="Live executive posture"
        className="rounded-2xl bg-[#16072B] text-white border border-[#3B1768] p-6 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div className="flex items-center gap-4">
            <CyeraWordmark dark />
            <span className="text-white/25" aria-hidden="true">|</span>
            <span className="text-[12.5px] font-mono tracking-tight text-[#C4B5FD]">
              Hour {metrics.hour} · Live Day-1 Posture
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-[12px] text-[#D8B4FE] font-mono tabular-nums">
              {pools.exploitation}% Exploit / {pools.exploration}% Canary / {pools.override}% Pins
            </span>
            <button
              type="button"
              onClick={onOpenPinModal}
              className="px-3 py-1.5 rounded-lg bg-[#2E1065] hover:bg-[#3B1768] border border-[#5B21B6] text-[12px] font-medium text-white transition-colors whitespace-nowrap"
            >
              Pin Scope to Fast Lane
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
          <div className="rounded-xl bg-[#240E42] border border-[#4C1D95]/70 px-5 py-4">
            <div className="text-[32px] font-semibold font-mono tabular-nums leading-none text-white">
              {metrics.verifiedToxicCount}
            </div>
            <div className="text-[13px] font-medium text-[#DDD6FE] mt-2">
              Verified Toxic Exposures
            </div>
            <div className="text-[12px] text-[#A78BFA] mt-0.5">
              Content-confirmed via micro-sampling
            </div>
          </div>

          <div className="rounded-xl bg-[#240E42] border border-[#4C1D95]/70 px-5 py-4">
            <div className="text-[32px] font-semibold font-mono tabular-nums leading-none text-[#86EFAC]">
              ±{metrics.residualBoundPct}%
            </div>
            <div className="text-[13px] font-medium text-[#DDD6FE] mt-2">
              Residual Blind-Spot Bound
            </div>
            <div className="text-[12px] text-[#A78BFA] mt-0.5">
              {pools.exploration > 0
                ? `${metrics.canaryLiftPct > 0 ? `+${metrics.canaryLiftPct}% canary lift` : 'Stratified canary sampling active'}`
                : 'Canaries disabled — blind spots unbounded'}
            </div>
          </div>

          <div className="rounded-xl bg-[#240E42] border border-[#4C1D95]/70 px-5 py-4">
            <div className="text-[32px] font-semibold font-mono tabular-nums leading-none text-white">
              {pinnedScopes.length} / {MAX_PINNED_SCOPES}
            </div>
            <div className="text-[13px] font-medium text-[#DDD6FE] mt-2">
              Pinned Strategic Scopes
            </div>
            <div className="text-[12px] text-[#A78BFA] mt-0.5">
              Guaranteed {pools.override}% fast-lane SLA
            </div>
          </div>
        </div>

        {/* 24-Hour Coverage & Confidence Meter + Transparent Uncertainty Framing */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-4 border-t border-white/10 items-center">
          <div className="lg:col-span-7 space-y-2.5">
            <div className="flex items-center justify-between text-[12.5px]">
              <span className="font-medium text-[#E9D5FF]">
                24-Hour High-Exposure Estate Verification
              </span>
              <span className="font-mono tabular-nums font-semibold text-white">
                {metrics.highExposureVerifiedPct}% verified · {metrics.day1RecallPct}% Day-1 recall
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-[#2E1065] overflow-hidden flex">
              <div
                className="h-full bg-[#86EFAC] transition-all duration-300"
                style={{ width: `${Math.min(100, metrics.highExposureVerifiedPct)}%` }}
                title="Content-verified via micro-sampling or full-depth"
              />
              <div
                className="h-full bg-[#8B5CF6]/70 transition-all duration-300"
                style={{
                  width: `${Math.max(0, Math.min(100 - metrics.highExposureVerifiedPct, metrics.hour >= 2 ? 100 - metrics.highExposureVerifiedPct : 0))}%`,
                }}
                title="Metadata-mapped exposure baseline"
              />
            </div>
            <div className="flex flex-wrap items-center gap-4 text-[11.5px] text-[#C4B5FD]">
              <span>
                Control-plane mapped:{' '}
                <strong className="text-white font-mono tabular-nums">
                  {metrics.metadataMappedStores.toLocaleString()}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Content-sampled:{' '}
                <strong className="text-white font-mono tabular-nums">
                  {metrics.contentSampledStores.toLocaleString()}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Action rate:{' '}
                <strong className="text-[#86EFAC] font-mono tabular-nums">
                  {metrics.actionRatePct}%
                </strong>
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 text-[12.5px] text-[#DDD6FE] space-y-1.5 lg:border-l lg:border-white/10 lg:pl-5">
            <div className="font-semibold text-white">Transparent Uncertainty Framing</div>
            <p className="text-[#C4B5FD] leading-relaxed">
              Verified findings are content-confirmed via micro-sampling (&gt;95% confidence).
              Predicted hotspots ({metrics.predictedHotspotsCount} stores) reflect control-plane exposure +
              canary inference while full-depth classification runs in the background.
            </p>
          </div>
        </div>
      </section>

      {/* Two-Column Split: Verified Toxic Findings vs Predicted Hotspots */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Verified Toxic Exposures (Left 7 cols) */}
        <section className="lg:col-span-7 bg-white border border-[#E5E7EB] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#F3F4F6] flex items-center justify-between gap-4">
            <div>
              <h2 className="text-[15px] font-semibold text-[#111827]">
                Confirmed Toxic Exposures
              </h2>
              <p className="text-[12.5px] text-[#6B7280] mt-0.5">
                Sensitive data + active exposure path verified by micro-sampling
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('queue')}
              className="text-[12.5px] font-medium text-[#6D28D9] hover:text-[#5B21B6] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <span>Inspect Queue</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {verifiedToxicStores.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <Sparkles className="w-7 h-7 text-[#8B5CF6] mx-auto mb-2.5" />
              <div className="text-[14px] font-semibold text-[#111827]">
                {metrics.hour === 0
                  ? 'Deployment initialized — waiting for Phase 1 sweep'
                  : 'Phase 1 Control-Plane Sweep in progress (Hours 0–2)'}
              </div>
              <p className="text-[13px] text-[#6B7280] max-w-md mx-auto mt-1">
                Cyera maps IAM, bucket ACLs, and network reachability across all 352,400 stores
                first. Content verification begins at Hour 2. Scrub to Hour 6+ to see confirmed
                toxic risks.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#F3F4F6]">
              {verifiedToxicStores.map(({ store, scan }) => {
                const ticketed = ticketedIds.includes(store.id);
                const remediated = remediatedIds.includes(store.id);
                return (
                  <button
                    key={store.id}
                    type="button"
                    onClick={() => onSelectStore(store)}
                    className="w-full text-left px-5 py-3.5 hover:bg-[#F9FAFB] transition-colors flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <EngineTile engine={store.engine} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[13.5px] font-semibold text-[#111827] truncate">
                            {store.name}
                          </span>
                          <span
                            className={`text-[11px] font-medium px-2 py-0.5 rounded shrink-0 ${
                              store.sensitivity === 'Restricted'
                                ? 'bg-[#FCE7F3] text-[#9D174D]'
                                : 'bg-[#FEF3C7] text-[#92400E]'
                            }`}
                          >
                            {store.sensitivity}
                          </span>
                        </div>
                        <div className="text-[12px] text-[#6B7280] mt-0.5 flex items-center gap-1.5 truncate">
                          <span className="truncate">{store.businessUnit}</span>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">{store.driver}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums text-[#374151] whitespace-nowrap shrink-0">
                            {store.recordsExposed} records
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      {remediated ? (
                        <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#059669] bg-[#ECFDF5] border border-[#A7F3D0] px-2.5 py-1 rounded-md whitespace-nowrap">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Remediated
                        </span>
                      ) : ticketed ? (
                        <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#2563EB] bg-[#EFF6FF] border border-[#BFDBFE] px-2.5 py-1 rounded-md whitespace-nowrap">
                          Jira Routed
                        </span>
                      ) : (
                        <span className="text-[11.5px] font-mono tabular-nums px-2 py-1 rounded border border-[#E5E7EB] text-[#374151] bg-white whitespace-nowrap">
                          {scan.method === 'Full-Depth Verified' ? 'Full-Depth' : `${store.confidencePct}% Micro-Sampled`}
                        </span>
                      )}
                      <Eye className="w-4 h-4 text-[#9CA3AF]" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Predicted Hotspots & Pinned Scopes (Right 5 cols) */}
        <section className="lg:col-span-5 space-y-5">
          <div className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#F3F4F6] flex items-center justify-between">
              <div>
                <h2 className="text-[15px] font-semibold text-[#111827]">
                  North Star Day-1 Scorecard
                </h2>
                <p className="text-[12.5px] text-[#6B7280] mt-0.5">
                  Deck targets vs. live simulation state
                </p>
              </div>
              <ShieldAlert className="w-4 h-4 text-[#6D28D9]" />
            </div>

            <div className="grid grid-cols-2 divide-x divide-y divide-[#F3F4F6]">
              <div className="p-4">
                <div className="text-[12px] text-[#6B7280]">Time-to-First-Critical</div>
                <div className="text-[22px] font-semibold font-mono tabular-nums text-[#111827] mt-1">
                  {metrics.timeToFirstCriticalHrs} hrs
                </div>
                <div className="text-[11.5px] text-[#059669] mt-0.5">Target &lt; 4 hrs</div>
              </div>
              <div className="p-4">
                <div className="text-[12px] text-[#6B7280]">Day-1 Recall</div>
                <div className="text-[22px] font-semibold font-mono tabular-nums text-[#111827] mt-1">
                  {metrics.day1RecallPct}%
                </div>
                <div className="text-[11.5px] text-[#6B7280] mt-0.5">Target &gt; 80% by Hr 24</div>
              </div>
              <div className="p-4">
                <div className="text-[12px] text-[#6B7280]">Action Rate</div>
                <div className="text-[22px] font-semibold font-mono tabular-nums text-[#111827] mt-1">
                  {metrics.actionRatePct}%
                </div>
                <div className="text-[11.5px] text-[#6B7280] mt-0.5">Target &gt; 65% ticketed</div>
              </div>
              <div className="p-4">
                <div className="text-[12px] text-[#6B7280]">Canary Lift</div>
                <div className="text-[22px] font-semibold font-mono tabular-nums text-[#6D28D9] mt-1">
                  +{metrics.canaryLiftPct}%
                </div>
                <div className="text-[11.5px] text-[#6B7280] mt-0.5">vs. metadata-only</div>
              </div>
            </div>
          </div>

          {/* Predicted Hotspots queued for sampling */}
          <div className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#F3F4F6] flex items-center justify-between">
              <div>
                <h3 className="text-[14px] font-semibold text-[#111827]">
                  Metadata-Predicted Hotspots
                </h3>
                <p className="text-[12px] text-[#6B7280]">
                  {predictedHotspots.length} sample cohorts awaiting slice verification
                </p>
              </div>
              <span className="text-[11.5px] font-mono text-[#6B7280]">
                {metrics.predictedHotspotsCount} estate-wide
              </span>
            </div>

            {predictedHotspots.length === 0 ? (
              <div className="px-5 py-6 text-[12.5px] text-[#6B7280] text-center">
                {metrics.hour === 0
                  ? 'Scrub past Hour 0 to populate control-plane hotspots.'
                  : 'All high-exposure cohorts in this view have entered content verification.'}
              </div>
            ) : (
              <div className="divide-y divide-[#F3F4F6]">
                {predictedHotspots.slice(0, 4).map(({ store }) => (
                  <button
                    key={store.id}
                    type="button"
                    onClick={() => onSelectStore(store)}
                    className="w-full text-left px-5 py-3 hover:bg-[#F9FAFB] flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium text-[#111827] truncate">
                        {store.name}
                      </div>
                      <div className="text-[11.5px] text-[#6B7280]">
                        {store.driver} · Metadata-Only
                      </div>
                    </div>
                    <span className="text-[12px] font-mono tabular-nums font-semibold text-[#92400E] bg-[#FEF3C7] px-2 py-0.5 rounded shrink-0">
                      Score {store.exposureScore}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
