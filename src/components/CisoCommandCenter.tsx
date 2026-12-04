import React, { useState } from 'react';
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
  const [showAllVerified, setShowAllVerified] = useState(false);
  const [showAllLikely, setShowAllLikely] = useState(false);

  const storeStates = datastores.map((store) => ({
    store,
    scan: getStoreScanState(store, metrics.hour, pools, pinnedScopes, canaryPromoted),
  }));

  const verifiedToxicStores =
    metrics.hour <= 2
      ? []
      : storeStates.filter(
          ({ store, scan }) =>
            store.isToxic &&
            (scan.method === 'Micro-Sampled' || scan.method === 'Full-Depth Verified')
        );

  const predictedHotspots =
    metrics.hour === 0
      ? []
      : storeStates.filter(
          ({ store, scan }) =>
            store.exposureScore >= 70 &&
            (scan.method === 'Metadata-Only' || scan.method === 'Queued')
        );

  const notYetLookedAtCount = Math.max(
    0,
    metrics.totalEstateStores - metrics.contentSampledStores
  );

  const visibleVerified = showAllVerified
    ? verifiedToxicStores
    : verifiedToxicStores.slice(0, 9);

  const visibleLikely = showAllLikely
    ? predictedHotspots
    : predictedHotspots.slice(0, 4);

  return (
    <div className="space-y-6">
      {/* Coverage notice if Spot-Check or Customer-Pinned capacity drops to 0% */}
      {metrics.blindSpotWarning && (
        <div
          role="alert"
          className="rounded-xl border border-[#FCD34D] bg-[#FFFBEB] px-4 py-3 flex items-start gap-3 text-[13px] text-[#92400E]"
        >
          <AlertTriangle className="w-4 h-4 text-[#D97706] shrink-0 mt-0.5" />
          <div className="flex-1">
            <span className="font-semibold">Coverage Notice: </span>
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

      {/* Executive Day-1 Posture Card */}
      <section
        aria-label="Live executive posture"
        className="rounded-2xl bg-[#16072B] text-white border border-[#3B1768] p-6 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div className="flex items-center gap-4">
            <CyeraWordmark dark />
            <span className="text-white/25" aria-hidden="true">|</span>
            <span className="text-[12.5px] font-mono tracking-tight text-[#C4B5FD]">
              Hour {metrics.hour} · Day-1 Posture
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-[12px] text-[#D8B4FE] font-mono tabular-nums mr-1">
              {pools.exploitation}% Highest-Risk / {pools.exploration}% Spot-Check / {pools.override}% Pinned ({pinnedScopes.length}/{MAX_PINNED_SCOPES})
            </span>
            <button
              type="button"
              onClick={() => onNavigate('brief')}
              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-[12px] font-medium text-[#E9D5FF] transition-colors whitespace-nowrap inline-flex items-center gap-1"
            >
              <span>Day-1 Brief Report</span>
              <ArrowRight className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={onOpenPinModal}
              className="px-3 py-1.5 rounded-lg bg-[#2E1065] hover:bg-[#3B1768] border border-[#5B21B6] text-[12px] font-medium text-white transition-colors whitespace-nowrap"
            >
              Pin Scope to Fast Lane
            </button>
          </div>
        </div>

        {/* Fewer, Bigger Numbers: Verified now / Likely, not verified / Not yet looked at */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
          <div className="rounded-xl bg-[#240E42] border border-[#4C1D95]/70 px-5 py-4">
            <div className="text-[36px] font-semibold font-mono tabular-nums leading-none text-white">
              {metrics.verifiedToxicCount}
            </div>
            <div className="text-[13.5px] font-medium text-[#DDD6FE] mt-2">
              Verified now
            </div>
            <div className="text-[12px] text-[#A78BFA] mt-0.5">
              Confirmed toxic data + exposure path
            </div>
          </div>

          <div className="rounded-xl bg-[#240E42] border border-[#4C1D95]/70 px-5 py-4">
            <div className="text-[36px] font-semibold font-mono tabular-nums leading-none text-[#FDE68A]">
              {metrics.predictedHotspotsCount}
            </div>
            <div className="text-[13.5px] font-medium text-[#DDD6FE] mt-2">
              Likely, not verified
            </div>
            <div className="text-[12px] text-[#A78BFA] mt-0.5">
              Flagged by Metadata Map; awaiting content check
            </div>
          </div>

          <div className="rounded-xl bg-[#240E42] border border-[#4C1D95]/70 px-5 py-4">
            <div className="text-[36px] font-semibold font-mono tabular-nums leading-none text-[#C4B5FD]">
              {notYetLookedAtCount.toLocaleString()}
            </div>
            <div className="text-[13.5px] font-medium text-[#DDD6FE] mt-2">
              Not yet looked at
            </div>
            <div className="text-[12px] text-[#A78BFA] mt-0.5">
              Remaining stores queued for Day 2+ deep scan
            </div>
          </div>
        </div>

        {/* Estate Verification Bar + Defined Uncertainty */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-4 border-t border-white/10 items-center">
          <div className="lg:col-span-7 space-y-2.5">
            <div className="flex items-center justify-between text-[12.5px]">
              <span className="font-medium text-[#E9D5FF]">
                High-Risk Estate Content Verification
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
                title="Mapped via Metadata Map"
              />
            </div>
            <div className="flex flex-wrap items-center gap-4 text-[11.5px] text-[#C4B5FD]">
              <span>
                Metadata Map:{' '}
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

          <div className="lg:col-span-5 text-[12.5px] text-[#DDD6FE] space-y-1 lg:border-l lg:border-white/10 lg:pl-5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-semibold text-white">Uncertainty on unscanned estate</span>
              <span className="font-mono tabular-nums text-[18px] font-semibold text-[#86EFAC]">
                ±{metrics.residualBoundPct}%
              </span>
            </div>
            <p className="text-[#C4B5FD] leading-relaxed">
              Shows what we verified, what we guessed, and what we haven&apos;t looked at yet.{' '}
              {pools.exploration > 0
                ? `Bounds the max % of unscanned stores likely holding hidden risk (${pools.exploration}% Spot-Check active).`
                : 'Spot-Check is 0%, so risk on unscanned private stores is unbounded.'}
            </p>
          </div>
        </div>
      </section>

      {/* Two-Column Split: Verified now (1:1 drill-down) vs Scorecard & Likely, not verified */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Verified now drill-down (Left 7 cols) */}
        <section className="lg:col-span-7 bg-white border border-[#E5E7EB] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#F3F4F6] flex items-center justify-between gap-4">
            <div>
              <h2 className="text-[15px] font-semibold text-[#111827]">
                Verified now ({verifiedToxicStores.length})
              </h2>
              <p className="text-[12.5px] text-[#6B7280] mt-0.5">
                All {verifiedToxicStores.length} confirmed toxic exposures are inspectable below
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('queue')}
              className="text-[12.5px] font-medium text-[#6D28D9] hover:text-[#5B21B6] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <span>Open Decision Queue</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {verifiedToxicStores.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <Sparkles className="w-7 h-7 text-[#8B5CF6] mx-auto mb-2.5" />
              <div className="text-[14px] font-semibold text-[#111827]">
                {metrics.hour === 0
                  ? 'Waiting for Metadata Map'
                  : 'Metadata Map running across 352,400 stores (Hours 0–2)'}
              </div>
              <p className="text-[13px] text-[#6B7280] max-w-md mx-auto mt-1">
                Cyera maps IAM, bucket ACLs, and reachability first. Content sampling begins at Hour
                2—scrub to Hour 6+ to see confirmed toxic exposures.
              </p>
            </div>
          ) : (
            <>
              <div className="divide-y divide-[#F3F4F6]">
                {visibleVerified.map(({ store, scan }) => {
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
                            Ticketed
                          </span>
                        ) : (
                          <span className="text-[11.5px] font-mono tabular-nums px-2 py-1 rounded border border-[#E5E7EB] text-[#374151] bg-white whitespace-nowrap">
                            {scan.method === 'Full-Depth Verified'
                              ? 'Full-Depth'
                              : `${store.confidencePct}% Micro-Sampled`}
                          </span>
                        )}
                        <Eye className="w-4 h-4 text-[#9CA3AF]" />
                      </div>
                    </button>
                  );
                })}
              </div>

              {verifiedToxicStores.length > 9 && (
                <div className="px-5 py-3 bg-[#FAFAFB] border-t border-[#F3F4F6] flex items-center justify-between text-[12.5px]">
                  <span className="text-[#6B7280]">
                    Showing {visibleVerified.length} of {verifiedToxicStores.length} verified stores
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowAllVerified((v) => !v)}
                    className="font-medium text-[#6D28D9] hover:text-[#5B21B6]"
                  >
                    {showAllVerified
                      ? 'Show fewer'
                      : `Show all ${verifiedToxicStores.length} verified stores`}
                  </button>
                </div>
              )}
            </>
          )}
        </section>

        {/* Right 5 cols: Day-1 Scorecard & Likely, not verified */}
        <section className="lg:col-span-5 space-y-5">
          <div className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#F3F4F6] flex items-center justify-between">
              <div>
                <h2 className="text-[15px] font-semibold text-[#111827]">
                  Day-1 Outcome Metrics
                </h2>
                <p className="text-[12.5px] text-[#6B7280] mt-0.5">
                  Speed, coverage, and triage action targets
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
                <div className="text-[11.5px] text-[#6B7280] mt-0.5">
                  {metrics.actionsTakenCount}/{metrics.verifiedToxicCount} ticketed (Target &gt; 65%)
                </div>
              </div>
              <div className="p-4">
                <div className="text-[12px] text-[#6B7280]">Spot-Check Lift</div>
                <div className="text-[22px] font-semibold font-mono tabular-nums text-[#6D28D9] mt-1">
                  +{metrics.canaryLiftPct}%
                </div>
                <div className="text-[11.5px] text-[#6B7280] mt-0.5">vs. Metadata Map alone</div>
              </div>
            </div>
          </div>

          {/* Likely, not verified drill-down */}
          <div className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#F3F4F6] flex items-center justify-between">
              <div>
                <h3 className="text-[14px] font-semibold text-[#111827]">
                  Likely, not verified ({predictedHotspots.length})
                </h3>
                <p className="text-[12px] text-[#6B7280]">
                  High-exposure stores flagged by Metadata Map awaiting slice verification
                </p>
              </div>
            </div>

            {predictedHotspots.length === 0 ? (
              <div className="px-5 py-6 text-[12.5px] text-[#6B7280] text-center">
                {metrics.hour === 0
                  ? 'Scrub past Hour 0 to populate Metadata Map hotspots.'
                  : 'All high-exposure stores in this view have been content-verified.'}
              </div>
            ) : (
              <>
                <div className="divide-y divide-[#F3F4F6]">
                  {visibleLikely.map(({ store }) => (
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
                {predictedHotspots.length > 4 && (
                  <div className="px-5 py-2.5 bg-[#FAFAFB] border-t border-[#F3F4F6] flex items-center justify-between text-[12px]">
                    <span className="text-[#6B7280]">
                      Showing {visibleLikely.length} of {predictedHotspots.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowAllLikely((v) => !v)}
                      className="font-medium text-[#6D28D9] hover:text-[#5B21B6]"
                    >
                      {showAllLikely ? 'Show fewer' : `Show all ${predictedHotspots.length}`}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
