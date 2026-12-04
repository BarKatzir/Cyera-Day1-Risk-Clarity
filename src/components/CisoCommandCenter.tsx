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
import { EngineTile } from './CyeraIcons';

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

  const visibleVerified = showAllVerified
    ? verifiedToxicStores
    : verifiedToxicStores.slice(0, 9);

  const visibleLikely = showAllLikely
    ? predictedHotspots
    : predictedHotspots.slice(0, 4);

  return (
    <div className="space-y-5">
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

      {/* Compact Operational Dispatch Bar (executive posture widget now lives on Dashboard) */}
      <section
        aria-label="Operational queue summary"
        className="bg-white border border-[#E5E7EB] rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-4"
      >
        <div className="flex flex-wrap items-center gap-4 text-[13px]">
          <span className="font-semibold text-[#111827]">
            Hour {metrics.hour} Active Triage
          </span>
          <span className="text-[#D1D5DB]" aria-hidden="true">
            |
          </span>
          <span className="text-[#4B5563]">
            Verified:{' '}
            <strong className="font-mono tabular-nums text-[#111827]">
              {metrics.verifiedToxicCount}
            </strong>
          </span>
          <span aria-hidden="true" className="text-[#D1D5DB]">
            ·
          </span>
          <span className="text-[#4B5563]">
            Pending slice:{' '}
            <strong className="font-mono tabular-nums text-[#92400E]">
              {metrics.predictedHotspotsCount}
            </strong>
          </span>
          <span aria-hidden="true" className="text-[#D1D5DB]">
            ·
          </span>
          <span className="text-[#4B5563]">
            Worker split:{' '}
            <strong className="font-mono tabular-nums text-[#6D28D9]">
              {pools.exploitation}/{pools.exploration}/{pools.override}
            </strong>{' '}
            ({pinnedScopes.length}/{MAX_PINNED_SCOPES} pinned)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="text-[12.5px] font-medium text-[#6D28D9] hover:text-[#5B21B6] inline-flex items-center gap-1 whitespace-nowrap"
          >
            <span>Board Dashboard</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onOpenPinModal}
            className="px-3 py-1.5 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F9FAFB] text-[12px] font-medium text-[#111827] whitespace-nowrap"
          >
            Pin Scope to Fast Lane
          </button>
        </div>
      </section>

      {/* Two-Column Operational Split: Verified now (1:1 drill-down) vs Scorecard & Likely, not verified */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Verified now operational remediation list (Left 7 cols) */}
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

        {/* Right 5 cols: Day-1 Outcome Metrics & Likely, not verified */}
        <section className="lg:col-span-5 space-y-5">
          <div className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-[#F3F4F6] flex items-center justify-between">
              <div>
                <h2 className="text-[15px] font-semibold text-[#111827]">
                  Day-1 Operational Telemetry
                </h2>
                <p className="text-[12.5px] text-[#6B7280] mt-0.5">
                  Benchmark targets to be set after full scan · outcome metrics are post-POC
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
                <div
                  className={`text-[11.5px] mt-0.5 ${
                    metrics.deliverySliStatus === 'pass'
                      ? 'text-[#059669]'
                      : metrics.deliverySliStatus === 'at-risk'
                      ? 'text-[#D97706]'
                      : metrics.deliverySliStatus === 'fail'
                      ? 'text-[#DC2626]'
                      : 'text-[#6B7280]'
                  }`}
                >
                  24h SLI: {metrics.deliverySliLabel}
                </div>
              </div>
              <div className="p-4">
                <div className="text-[12px] text-[#6B7280]">Coverage vs. Full Scan</div>
                <div className="text-[22px] font-semibold font-mono tabular-nums text-[#111827] mt-1">
                  {metrics.day1RecallPct}%
                </div>
                <div className="text-[11.5px] text-[#6B7280] mt-0.5">Target: TBD post-full-scan</div>
              </div>
              <div className="p-4">
                <div className="text-[12px] text-[#6B7280]">Action Rate (Post-POC)</div>
                <div className="text-[22px] font-semibold font-mono tabular-nums text-[#111827] mt-1">
                  {metrics.actionRatePct}%
                </div>
                <div className="text-[11.5px] text-[#6B7280] mt-0.5">
                  {metrics.actionsTakenCount}/{metrics.verifiedToxicCount} ticketed (post-POC metric)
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
