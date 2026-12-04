import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Database,
  Eye,
  Info,
  Radar,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { getStoreScanState, MAX_PINNED_SCOPES } from '../engine/simulation';
import {
  DataClassItem,
  DatastoreItem,
  Day1Metrics,
  NavView,
  PinnedScope,
  PoolAllocation,
} from '../types/cyera';
import { CyeraWordmark, EngineTile } from './CyeraIcons';

interface Day1BriefViewProps {
  metrics: Day1Metrics;
  pools: PoolAllocation;
  pinnedScopes: PinnedScope[];
  canaryPromoted: boolean;
  datastores: DatastoreItem[];
  dataClasses: DataClassItem[];
  ticketedIds: string[];
  remediatedIds: string[];
  onSelectStore: (store: DatastoreItem) => void;
  onNavigate: (nav: NavView) => void;
  onOpenPinModal: () => void;
}

const TRACKED_CATEGORIES: { id: DataClassItem['category']; label: string }[] = [
  { id: 'Financial', label: 'PCI / Financial' },
  { id: 'PII', label: 'PII' },
  { id: 'Healthcare', label: 'PHI / Healthcare' },
  { id: 'Credentials', label: 'Credentials' },
  { id: 'IP', label: 'Corporate IP' },
];

type DrilldownTab = 'verified' | 'likely' | 'unscanned';

export function Day1BriefView({
  metrics,
  pools,
  pinnedScopes,
  canaryPromoted,
  datastores,
  dataClasses,
  ticketedIds,
  remediatedIds,
  onSelectStore,
  onNavigate,
  onOpenPinModal,
}: Day1BriefViewProps) {
  const [copied, setCopied] = useState(false);
  const [hoveredTooltip, setHoveredTooltip] = useState<'exposure' | 'addressed' | null>(null);
  const [pinnedTooltip, setPinnedTooltip] = useState<'exposure' | 'addressed' | null>(null);
  const [activeDrilldown, setActiveDrilldown] = useState<DrilldownTab | null>(null);
  const [showAllDrilldown, setShowAllDrilldown] = useState(false);
  const drilldownRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (activeDrilldown) {
      drilldownRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [activeDrilldown]);

  const isExposureOpen = hoveredTooltip === 'exposure' || pinnedTooltip === 'exposure';
  const isAddressedOpen = hoveredTooltip === 'addressed' || pinnedTooltip === 'addressed';

  const states = datastores.map((store) => ({
    store,
    scan: getStoreScanState(store, metrics.hour, pools, pinnedScopes, canaryPromoted),
  }));

  const verifiedToxicStores =
    metrics.hour <= 2
      ? []
      : states.filter(
          ({ store, scan }) =>
            store.isToxic &&
            (scan.method === 'Micro-Sampled' || scan.method === 'Full-Depth Verified')
        );

  const predictedHotspots =
    metrics.hour === 0
      ? []
      : states.filter(
          ({ store, scan }) =>
            store.exposureScore >= 70 &&
            (scan.method === 'Metadata-Only' || scan.method === 'Queued')
        );

  const microSampledCount = states.filter((s) => s.scan.method === 'Micro-Sampled').length;
  const fullDepthCount = states.filter((s) => s.scan.method === 'Full-Depth Verified').length;
  const notYetLookedAtCount = Math.max(
    0,
    metrics.totalEstateStores - metrics.contentSampledStores
  );

  const discoveredClasses = dataClasses.filter((dc) => metrics.hour >= dc.discoveredAtHour);
  const categoryCoverage = TRACKED_CATEGORIES.map((cat) => {
    const hits = discoveredClasses.filter((dc) => dc.category === cat.id).length;
    return { ...cat, hits, active: hits > 0 };
  });
  const activeCategoryCount = categoryCoverage.filter((c) => c.active).length;

  // Synced directly to simulation.ts actionsTakenCount (no drift across screens)
  const activeMitigations = metrics.actionsTakenCount;
  const baseBlastRadiusM =
    metrics.hour <= 2 ? 0 : Number((metrics.verifiedToxicCount * 0.68).toFixed(1));
  const reducedBlastRadiusM =
    metrics.hour <= 2 ? 0 : Number((activeMitigations * 0.68).toFixed(1));

  const complianceDomains = [
    {
      framework: 'PCI-DSS 4.0',
      scope: 'Payments & Billing (S3 + Snowflake)',
      status: metrics.hour <= 2 ? 'Mapping Scope' : 'Findings Verified',
      tone: metrics.hour <= 2 ? 'neutral' : 'warn',
      evidence:
        metrics.hour <= 2
          ? 'Metadata Map ACL audit complete'
          : '872.5K PANs verified via Highest-Risk First; Jira/S3 lock ready',
      storeId: 'ds-s3-billing',
    },
    {
      framework: 'HIPAA Security Rule',
      scope: 'Healthcare Claims SMB & RDS',
      status: metrics.hour >= 8 ? 'Customer-Pinned · Verified' : 'Queued in 5% Lane',
      tone: metrics.hour >= 8 ? 'ok' : 'neutral',
      evidence:
        metrics.hour >= 8
          ? '771.4K ICD-10 & SSN records verified; ServiceNow ticket open'
          : 'Scheduled for Hour 8 Customer-Pinned sampling',
      storeId: 'ds-smb-healthcare',
    },
    {
      framework: 'M&A Day-1 Diligence',
      scope: 'FinPay AWS Org & Snowflake Ledger',
      status: pinnedScopes.some((p) => p.id === 'pin-finpay')
        ? metrics.hour >= 6
          ? 'Diligence Verified'
          : 'In 5% Pinned Lane'
        : 'Not Pinned',
      tone:
        pinnedScopes.some((p) => p.id === 'pin-finpay') && metrics.hour >= 6
          ? 'ok'
          : 'neutral',
      evidence:
        metrics.hour >= 6
          ? '318.9K EU IBANs + RSA keys surfaced on PUBLIC role before close'
          : 'Prioritized ahead of general estate queue',
      storeId: 'ds-snow-finpay',
    },
    {
      framework: 'Corporate IP & GDPR',
      scope: 'SharePoint, Box & EU Tenant',
      status: metrics.hour >= 5 ? 'External Shares Flagged' : 'Metadata Mapped',
      tone: metrics.hour >= 5 ? 'warn' : 'neutral',
      evidence:
        metrics.hour >= 5
          ? '12.4K patent docs & 561.4K payroll files traced to external links'
          : 'Sharing permissions inventoried across M365',
      storeId: 'ds-sp-ip',
    },
  ];

  const boardMemoText = `EXECUTIVE DATA RISK BRIEF — DAY 1 (HOUR ${metrics.hour}/24)
1. What Matters for the Board
• 24h Delivery SLI: ${metrics.deliverySliLabel} (${metrics.deliverySliDetail}; ${metrics.hour <= 2 ? '2h map' : `${metrics.timeToFirstCriticalHrs}h to 1st critical`}).
• Verified now: ${metrics.verifiedToxicCount} confirmed toxic stores (~$${baseBlastRadiusM}M illustrative exposure @ $680K/store).
• Risk Addressed: ${activeMitigations} of ${metrics.verifiedToxicCount} verified stores ticketed/locked (${metrics.actionRatePct}% post-POC action rate, ~$${reducedBlastRadiusM}M est. exposure addressed).
• Category Coverage: ${activeCategoryCount} of ${TRACKED_CATEGORIES.length} sensitive data categories confirmed (${categoryCoverage.filter((c) => c.active).map((c) => c.label).join(', ') || 'awaiting Hour 2+ content slice'}).

2. What We Verified, Guessed, and Haven't Looked At Yet
• Verified now (${metrics.contentSampledStores.toLocaleString()} stores sampled): Top-exposure stores (${pools.exploitation}% Highest-Risk First) and ${pools.override}% Customer-Pinned scopes verified via stratified micro-sampling.
• Likely, not verified (${metrics.predictedHotspotsCount} stores): High-exposure stores flagged by Metadata Map across all ${metrics.totalEstateStores.toLocaleString()} stores, queued for content checks.
• Uncertainty on unscanned estate (±${metrics.residualBoundPct}%): Estimated max % of unscanned stores holding hidden risk, bounded by ${pools.exploration}% Spot-Check sampling${canaryPromoted ? ' (caught & promoted 14 shadow-prod Terraform stores)' : ''}.
• Not yet looked at (${notYetLookedAtCount.toLocaleString()} stores): Lower-exposure encrypted stores and 480 TB log lakes (capped at 1,000 objects on Day 1) queued for Day 2–14 full scans.`;

  const handleCopy = () => {
    navigator.clipboard?.writeText(boardMemoText).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const toggleDrilldown = (tab: DrilldownTab) => {
    setShowAllDrilldown(false);
    setActiveDrilldown((prev) => (prev === tab ? null : tab));
  };

  const visibleDrillVerified = showAllDrilldown
    ? verifiedToxicStores
    : verifiedToxicStores.slice(0, 6);

  const visibleDrillLikely = showAllDrilldown
    ? predictedHotspots
    : predictedHotspots.slice(0, 6);

  return (
    <div className="space-y-6">
      {/* 1. First Widget: Day-1 Executive Risk & Compliance Brief */}
      <section className="bg-white border border-[#E5E7EB] rounded-xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#F3F4F6]">
          <div className="max-w-2xl">
            <div className="text-[12px] font-medium text-[#6D28D9]">
              Executive Dashboard · Board &amp; Compliance Brief · Hour {metrics.hour} Snapshot
            </div>
            <h2 className="text-[20px] font-semibold text-[#111827] tracking-tight mt-1">
              Day-1 Executive Risk &amp; Compliance Brief
            </h2>
            <p className="text-[13.5px] text-[#4B5563] mt-1 leading-relaxed">
              Shows what we verified, what we guessed, and what we haven&apos;t looked at yet.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('command')}
              className="text-[12.5px] font-medium text-[#6D28D9] hover:text-[#5B21B6] inline-flex items-center gap-1 px-2 py-2 whitespace-nowrap"
            >
              <span>Open Command Center</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onOpenPinModal}
              className="px-3.5 py-2 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F9FAFB] text-[13px] font-medium text-[#111827] whitespace-nowrap"
            >
              Pin Audit Scope
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-[13px] font-medium transition-colors whitespace-nowrap"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Copied Board Memo</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Copy Board Memo</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* 4 Business Value KPIs with direct drill-downs / references */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-5">
          <div className="p-4 rounded-xl bg-[#FAFAFB] border border-[#E5E7EB] relative flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] text-[#6B7280]">Exposure Verified Now</span>
                <button
                  type="button"
                  aria-label="Explain Exposure Verified Now"
                  aria-expanded={isExposureOpen}
                  onMouseEnter={() => setHoveredTooltip('exposure')}
                  onMouseLeave={() => setHoveredTooltip((t) => (t === 'exposure' ? null : t))}
                  onFocus={() => setHoveredTooltip('exposure')}
                  onBlur={() => {
                    setHoveredTooltip((t) => (t === 'exposure' ? null : t));
                    setPinnedTooltip((t) => (t === 'exposure' ? null : t));
                  }}
                  onClick={() => setPinnedTooltip((t) => (t === 'exposure' ? null : 'exposure'))}
                  className="p-1 -m-1 rounded-md text-[#6B7280] hover:text-[#6D28D9] hover:bg-[#EDE9FE]/60 transition-colors"
                >
                  <Info className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="text-[26px] font-semibold font-mono tabular-nums text-[#111827] mt-1">
                ${baseBlastRadiusM}M
              </div>
              <div className="text-[12px] text-[#4B5563] mt-1">
                {metrics.verifiedToxicCount} verified stores × $680K model
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowAllDrilldown(false);
                setActiveDrilldown('verified');
              }}
              className="mt-3 pt-2 border-t border-[#E5E7EB]/80 text-[12px] font-medium text-[#6D28D9] hover:text-[#5B21B6] inline-flex items-center gap-1 text-left"
            >
              <span>Inspect {metrics.verifiedToxicCount} verified stores</span>
              <ArrowRight className="w-3 h-3" />
            </button>
            {isExposureOpen && (
              <div
                role="tooltip"
                className="absolute left-0 top-full mt-2 z-30 w-72 rounded-xl bg-[#16072B] text-white border border-[#4C1D95] shadow-xl p-3 text-[12px] leading-relaxed"
              >
                <div className="font-semibold text-[#DDD6FE] mb-1">
                  Estimated Breach Exposure Model
                </div>
                Counts only content-verified toxic stores multiplied by a configurable{' '}
                <span className="font-mono text-[#86EFAC]">$680K</span> average incident
                benchmark ({metrics.verifiedToxicCount} × $680K = ${baseBlastRadiusM}M). Excludes
                unverified Metadata Map guesses.
              </div>
            )}
          </div>

          <div className="p-4 rounded-xl bg-[#FAFAFB] border border-[#E5E7EB] relative flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] text-[#6B7280]">Immediate Risk Addressed</span>
                <button
                  type="button"
                  aria-label="Explain Immediate Risk Addressed"
                  aria-expanded={isAddressedOpen}
                  onMouseEnter={() => setHoveredTooltip('addressed')}
                  onMouseLeave={() => setHoveredTooltip((t) => (t === 'addressed' ? null : t))}
                  onFocus={() => setHoveredTooltip('addressed')}
                  onBlur={() => {
                    setHoveredTooltip((t) => (t === 'addressed' ? null : t));
                    setPinnedTooltip((t) => (t === 'addressed' ? null : t));
                  }}
                  onClick={() => setPinnedTooltip((t) => (t === 'addressed' ? null : 'addressed'))}
                  className="p-1 -m-1 rounded-md text-[#6B7280] hover:text-[#6D28D9] hover:bg-[#EDE9FE]/60 transition-colors"
                >
                  <Info className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="text-[26px] font-semibold font-mono tabular-nums text-[#059669] mt-1">
                ${reducedBlastRadiusM}M
              </div>
              <div className="text-[12px] text-[#4B5563] mt-1">
                {activeMitigations} of {metrics.verifiedToxicCount} ticketed or locked ({metrics.actionRatePct}%)
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('command')}
              className="mt-3 pt-2 border-t border-[#E5E7EB]/80 text-[12px] font-medium text-[#6D28D9] hover:text-[#5B21B6] inline-flex items-center gap-1 text-left"
            >
              <span>Triage in Command Center</span>
              <ArrowRight className="w-3 h-3" />
            </button>
            {isAddressedOpen && (
              <div
                role="tooltip"
                className="absolute left-0 top-full mt-2 z-30 w-72 rounded-xl bg-[#16072B] text-white border border-[#4C1D95] shadow-xl p-3 text-[12px] leading-relaxed"
              >
                <div className="font-semibold text-[#DDD6FE] mb-1">
                  Active Mitigation Progress
                </div>
                Exposure tied to verified stores that already have an open Jira/ServiceNow ticket
                or direct access lock ({activeMitigations} × $680K = ${reducedBlastRadiusM}M).
                Measures action taken, not final closure.
              </div>
            )}
          </div>

          <div className="p-4 rounded-xl bg-[#FAFAFB] border border-[#E5E7EB] flex flex-col justify-between">
            <div>
              <div className="text-[12px] text-[#6B7280]">24h Delivery SLI</div>
              <div
                className={`text-[22px] font-semibold tracking-tight mt-1 ${
                  metrics.deliverySliStatus === 'pass'
                    ? 'text-[#059669]'
                    : metrics.deliverySliStatus === 'at-risk'
                    ? 'text-[#D97706]'
                    : metrics.deliverySliStatus === 'fail'
                    ? 'text-[#DC2626]'
                    : 'text-[#4B5563]'
                }`}
              >
                {metrics.deliverySliLabel}
              </div>
              <div className="text-[12px] text-[#4B5563] mt-1">
                {metrics.deliverySliDetail} ·{' '}
                {metrics.hour <= 2 ? '2h map' : `${metrics.timeToFirstCriticalHrs}h to 1st critical`}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('dataclasses')}
              className="mt-3 pt-2 border-t border-[#E5E7EB]/80 text-[12px] font-medium text-[#6D28D9] hover:text-[#5B21B6] inline-flex items-center gap-1 text-left"
            >
              <span>See {activeCategoryCount}/{TRACKED_CATEGORIES.length} Data Classes</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="p-4 rounded-xl bg-[#FAFAFB] border border-[#E5E7EB] flex flex-col justify-between">
            <div>
              <div className="text-[12px] text-[#6B7280]">Uncertainty on Unscanned Estate</div>
              <div className="text-[26px] font-semibold font-mono tabular-nums text-[#111827] mt-1">
                ±{metrics.residualBoundPct}%
              </div>
              <div className="text-[12px] text-[#4B5563] mt-1">
                {pools.exploration > 0
                  ? 'Max share of unscanned stores with hidden risk'
                  : 'Spot-Check off — unscanned estate unbounded'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('queue')}
              className="mt-3 pt-2 border-t border-[#E5E7EB]/80 text-[12px] font-medium text-[#6D28D9] hover:text-[#5B21B6] inline-flex items-center gap-1 text-left"
            >
              <span>Tune 85/10/5 split in Decision Queue</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      </section>

      {/* Coverage Warning Notice if Spot-Check or Customer-Pinned drops to 0% */}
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

      {/* 2. Second Widget: Live Executive Posture (promoted from Command Center, with inline drill-downs) */}
      <section
        aria-label="Live executive posture"
        className="rounded-2xl bg-[#16072B] text-white border border-[#3B1768] p-6 shadow-sm"
      >
        <div className="flex flex-wrap items-center justify-between gap-4 mb-5">
          <div className="flex items-center gap-4">
            <CyeraWordmark dark />
            <span className="text-white/25" aria-hidden="true">
              |
            </span>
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
              onClick={() => onNavigate('command')}
              className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-[12px] font-medium text-[#E9D5FF] transition-colors whitespace-nowrap inline-flex items-center gap-1"
            >
              <span>Operational Command Center</span>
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

        {/* 3 Clickable Posture Buckets — Drill-down directly from the Dashboard */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
          <button
            type="button"
            onClick={() => toggleDrilldown('verified')}
            aria-expanded={activeDrilldown === 'verified'}
            className={`text-left rounded-xl px-5 py-4 transition-colors border ${
              activeDrilldown === 'verified'
                ? 'bg-[#2E1065] border-[#A78BFA]'
                : 'bg-[#240E42] border-[#4C1D95]/70 hover:border-[#7C3AED]'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="text-[36px] font-semibold font-mono tabular-nums leading-none text-white">
                {metrics.verifiedToxicCount}
              </div>
              <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#DDD6FE]">
                <span>{activeDrilldown === 'verified' ? 'Hide' : 'Drill down'}</span>
                {activeDrilldown === 'verified' ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </span>
            </div>
            <div className="text-[13.5px] font-medium text-[#DDD6FE] mt-2">
              Verified now
            </div>
            <div className="text-[12px] text-[#A78BFA] mt-0.5">
              Confirmed toxic data + exposure path
            </div>
          </button>

          <button
            type="button"
            onClick={() => toggleDrilldown('likely')}
            aria-expanded={activeDrilldown === 'likely'}
            className={`text-left rounded-xl px-5 py-4 transition-colors border ${
              activeDrilldown === 'likely'
                ? 'bg-[#2E1065] border-[#A78BFA]'
                : 'bg-[#240E42] border-[#4C1D95]/70 hover:border-[#7C3AED]'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="text-[36px] font-semibold font-mono tabular-nums leading-none text-[#FDE68A]">
                {metrics.predictedHotspotsCount}
              </div>
              <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#DDD6FE]">
                <span>{activeDrilldown === 'likely' ? 'Hide' : 'Drill down'}</span>
                {activeDrilldown === 'likely' ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </span>
            </div>
            <div className="text-[13.5px] font-medium text-[#DDD6FE] mt-2">
              Likely, not verified
            </div>
            <div className="text-[12px] text-[#A78BFA] mt-0.5">
              Flagged by Metadata Map; awaiting content check
            </div>
          </button>

          <button
            type="button"
            onClick={() => toggleDrilldown('unscanned')}
            aria-expanded={activeDrilldown === 'unscanned'}
            className={`text-left rounded-xl px-5 py-4 transition-colors border ${
              activeDrilldown === 'unscanned'
                ? 'bg-[#2E1065] border-[#A78BFA]'
                : 'bg-[#240E42] border-[#4C1D95]/70 hover:border-[#7C3AED]'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="text-[36px] font-semibold font-mono tabular-nums leading-none text-[#C4B5FD]">
                {notYetLookedAtCount.toLocaleString()}
              </div>
              <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#DDD6FE]">
                <span>{activeDrilldown === 'unscanned' ? 'Hide' : 'Breakdown'}</span>
                {activeDrilldown === 'unscanned' ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </span>
            </div>
            <div className="text-[13.5px] font-medium text-[#DDD6FE] mt-2">
              Not yet looked at
            </div>
            <div className="text-[12px] text-[#A78BFA] mt-0.5">
              Remaining stores queued for Day 2+ deep scan
            </div>
          </button>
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
                  width: `${Math.max(
                    0,
                    Math.min(
                      100 - metrics.highExposureVerifiedPct,
                      metrics.hour >= 2 ? 100 - metrics.highExposureVerifiedPct : 0
                    )
                  )}%`,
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

      {/* Interactive Dashboard Drill-Down Panel (triggered from Posture buckets or KPI 1) */}
      {activeDrilldown && (
        <section
          ref={drilldownRef}
          aria-label="Dashboard posture drill-down"
          className="bg-white border border-[#DDD6FE] rounded-xl overflow-hidden shadow-xs"
        >
          <div className="px-5 py-3.5 bg-[#FAF5FF] border-b border-[#EDE9FE] flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  ['verified', `Verified now (${verifiedToxicStores.length})`],
                  ['likely', `Likely, not verified (${predictedHotspots.length})`],
                  ['unscanned', `Not yet looked at (${notYetLookedAtCount.toLocaleString()})`],
                ] as [DrilldownTab, string][]
              ).map(([tabId, label]) => (
                <button
                  key={tabId}
                  type="button"
                  onClick={() => {
                    setShowAllDrilldown(false);
                    setActiveDrilldown(tabId);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-[12.5px] font-medium transition-colors whitespace-nowrap ${
                    activeDrilldown === tabId
                      ? 'bg-[#6D28D9] text-white'
                      : 'bg-white border border-[#E5E7EB] text-[#4B5563] hover:text-[#111827]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() =>
                  onNavigate(activeDrilldown === 'unscanned' ? 'datastores' : 'command')
                }
                className="text-[12.5px] font-medium text-[#6D28D9] hover:text-[#5B21B6] inline-flex items-center gap-1 whitespace-nowrap"
              >
                <span>
                  {activeDrilldown === 'unscanned'
                    ? 'Browse Full Datastores Inventory'
                    : 'Open Full Queue in Command Center'}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setActiveDrilldown(null)}
                aria-label="Close drill-down panel"
                className="p-1.5 rounded-md text-[#6B7280] hover:bg-white hover:text-[#111827]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {activeDrilldown === 'verified' && (
            <>
              {verifiedToxicStores.length === 0 ? (
                <div className="px-6 py-10 text-center">
                  <Sparkles className="w-6 h-6 text-[#8B5CF6] mx-auto mb-2" />
                  <div className="text-[14px] font-semibold text-[#111827]">
                    {metrics.hour === 0
                      ? 'Waiting for Metadata Map'
                      : 'Metadata Map running across 352,400 stores (Hours 0–2)'}
                  </div>
                  <p className="text-[12.5px] text-[#6B7280] mt-1">
                    Content sampling starts at Hour 2—scrub to Hour 6+ to inspect verified findings.
                  </p>
                </div>
              ) : (
                <>
                  <div className="divide-y divide-[#F3F4F6]">
                    {visibleDrillVerified.map(({ store, scan }) => {
                      const ticketed = ticketedIds.includes(store.id);
                      const remediated = remediatedIds.includes(store.id);
                      return (
                        <button
                          key={store.id}
                          type="button"
                          onClick={() => onSelectStore(store)}
                          className="w-full text-left px-5 py-3 hover:bg-[#F9FAFB] transition-colors flex items-center justify-between gap-4"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <EngineTile engine={store.engine} />
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="text-[13.5px] font-semibold text-[#111827] truncate">
                                  {store.name}
                                </span>
                                <span className="text-[11.5px] text-[#6B7280] shrink-0">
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
                              <span className="text-[11.5px] font-medium text-[#059669]">
                                Remediated
                              </span>
                            ) : ticketed ? (
                              <span className="text-[11.5px] font-medium text-[#2563EB]">
                                Ticketed
                              </span>
                            ) : (
                              <span className="text-[11.5px] font-mono tabular-nums text-[#374151]">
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
                  {verifiedToxicStores.length > 6 && (
                    <div className="px-5 py-2.5 bg-[#FAFAFB] border-t border-[#F3F4F6] flex items-center justify-between text-[12px]">
                      <span className="text-[#6B7280]">
                        Showing {visibleDrillVerified.length} of {verifiedToxicStores.length} verified stores
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowAllDrilldown((v) => !v)}
                        className="font-medium text-[#6D28D9] hover:text-[#5B21B6]"
                      >
                        {showAllDrilldown
                          ? 'Show fewer'
                          : `Show all ${verifiedToxicStores.length} verified stores`}
                      </button>
                    </div>
                  )}
                </>
              )}
            </>
          )}

          {activeDrilldown === 'likely' && (
            <>
              {predictedHotspots.length === 0 ? (
                <div className="px-6 py-8 text-center text-[13px] text-[#6B7280]">
                  {metrics.hour === 0
                    ? 'Scrub past Hour 0 to populate Metadata Map hotspots.'
                    : 'All high-exposure stores in this slice are already content-verified.'}
                </div>
              ) : (
                <>
                  <div className="divide-y divide-[#F3F4F6]">
                    {visibleDrillLikely.map(({ store }) => (
                      <button
                        key={store.id}
                        type="button"
                        onClick={() => onSelectStore(store)}
                        className="w-full text-left px-5 py-3 hover:bg-[#F9FAFB] transition-colors flex items-center justify-between gap-4"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <EngineTile engine={store.engine} />
                          <div className="min-w-0">
                            <div className="text-[13.5px] font-medium text-[#111827] truncate">
                              {store.name}
                            </div>
                            <div className="text-[12px] text-[#6B7280] mt-0.5">
                              {store.businessUnit} · {store.driver} · Metadata-Only
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <span className="text-[12px] font-mono tabular-nums font-semibold text-[#92400E]">
                            Score {store.exposureScore}
                          </span>
                          <Eye className="w-4 h-4 text-[#9CA3AF]" />
                        </div>
                      </button>
                    ))}
                  </div>
                  {predictedHotspots.length > 6 && (
                    <div className="px-5 py-2.5 bg-[#FAFAFB] border-t border-[#F3F4F6] flex items-center justify-between text-[12px]">
                      <span className="text-[#6B7280]">
                        Showing {visibleDrillLikely.length} of {predictedHotspots.length} flagged stores
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowAllDrilldown((v) => !v)}
                        className="font-medium text-[#6D28D9] hover:text-[#5B21B6]"
                      >
                        {showAllDrilldown
                          ? 'Show fewer'
                          : `Show all ${predictedHotspots.length} flagged stores`}
                      </button>
                    </div>
                  )}
                </>
              )}
            </>
          )}

          {activeDrilldown === 'unscanned' && (
            <div className="p-5 grid grid-cols-1 md:grid-cols-3 gap-4 text-[13px]">
              <div className="p-4 rounded-lg bg-[#FAFAFB] border border-[#E5E7EB]">
                <div className="text-[12px] text-[#6B7280]">Deferred Low-Exposure Stores</div>
                <div className="text-[20px] font-semibold font-mono tabular-nums text-[#111827] mt-1">
                  {notYetLookedAtCount.toLocaleString()}
                </div>
                <p className="text-[12px] text-[#4B5563] mt-1 leading-relaxed">
                  Encrypted private stores and cold archives mapped via Metadata Map and scheduled for
                  Day 2–14 full inspection.
                </p>
              </div>
              <div className="p-4 rounded-lg bg-[#FAFAFB] border border-[#E5E7EB]">
                <div className="text-[12px] text-[#6B7280]">Large-Store Protection Cap</div>
                <div className="text-[20px] font-semibold font-mono tabular-nums text-[#111827] mt-1">
                  1,000 objects
                </div>
                <p className="text-[12px] text-[#4B5563] mt-1 leading-relaxed">
                  480 TB telemetry lakes are capped on Day 1 so massive logs cannot starve smaller
                  high-risk stores.
                </p>
              </div>
              <div className="p-4 rounded-lg bg-[#FAFAFB] border border-[#E5E7EB] flex flex-col justify-between">
                <div>
                  <div className="text-[12px] text-[#6B7280]">Statistical Risk Bound</div>
                  <div className="text-[20px] font-semibold font-mono tabular-nums text-[#059669] mt-1">
                    ±{metrics.residualBoundPct}%
                  </div>
                  <p className="text-[12px] text-[#4B5563] mt-1 leading-relaxed">
                    {pools.exploration}% Spot-Check sampling keeps unscanned hidden-risk exposure
                    bounded.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('queue')}
                  className="mt-3 text-[12px] font-medium text-[#6D28D9] hover:text-[#5B21B6] inline-flex items-center gap-1"
                >
                  <span>Adjust Spot-Check in Decision Queue</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* 3. Compliance & Audit Readiness Table with direct evidence drill-downs */}
      <section className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#F3F4F6] flex items-center justify-between gap-4">
          <div>
            <h3 className="text-[15px] font-semibold text-[#111827]">
              Regulatory Compliance &amp; Mandate Adherence
            </h3>
            <p className="text-[12.5px] text-[#6B7280] mt-0.5">
              Click any mandate row to inspect its primary datastore evidence directly
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('datastores')}
            className="text-[12.5px] font-medium text-[#6D28D9] hover:text-[#5B21B6] inline-flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <span>Verify Datastores</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E5E7EB] text-[12px] font-medium text-[#6B7280]">
                <th className="py-3 px-5">Mandate / Framework</th>
                <th className="py-3 px-4">Covered Scope</th>
                <th className="py-3 px-4">Day-1 Status</th>
                <th className="py-3 px-4">Verified Evidence</th>
                <th className="py-3 px-5 text-right">Reference</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F4F6] text-[13px]">
              {complianceDomains.map((row) => {
                const targetStore = datastores.find((d) => d.id === row.storeId);
                return (
                  <tr key={row.framework} className="hover:bg-[#F9FAFB] transition-colors">
                    <td className="py-3.5 px-5 font-semibold text-[#111827] whitespace-nowrap">
                      {row.framework}
                    </td>
                    <td className="py-3.5 px-4 text-[#374151]">{row.scope}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-md text-[12px] font-medium whitespace-nowrap ${
                          row.tone === 'ok'
                            ? 'bg-[#ECFDF5] text-[#059669]'
                            : row.tone === 'warn'
                            ? 'bg-[#FEF3C7] text-[#92400E]'
                            : 'bg-[#F3F4F6] text-[#4B5563]'
                        }`}
                      >
                        {row.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-[#4B5563]">{row.evidence}</td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() =>
                          targetStore ? onSelectStore(targetStore) : onNavigate('datastores')
                        }
                        className="text-[12.5px] font-medium text-[#6D28D9] hover:text-[#5B21B6] inline-flex items-center gap-1"
                      >
                        <span>Inspect store</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* 4. POC Success & Full-Scan Benchmark (aligned with Deck Slide 16) */}
      <section className="space-y-4">
        <div>
          <h3 className="text-[15.5px] font-semibold text-[#111827]">
            POC Success &amp; Full-Scan Benchmark
          </h3>
          <p className="text-[12.5px] text-[#6B7280] mt-0.5">
            Two measures for the POC: did we deliver in 24 hours, and is the sampled picture close to the full scan. Targets are set after the full-scan benchmark run; outcome metrics are post-POC.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl bg-[#16072B] text-white border border-[#3B1768] p-5 flex flex-col justify-between">
            <div>
              <div className="text-[11.5px] font-medium text-[#C4B5FD]">Delivery SLI</div>
              <div className="text-[24px] font-semibold font-mono tabular-nums mt-1.5">
                24 h · {metrics.deliverySliLabel}
              </div>
              <p className="text-[12.5px] text-[#DDD6FE] mt-2 leading-relaxed">
                Metadata scan plus 10% micro-sampling completed within 24 hours of connect. Binary contract with the CISO.
              </p>
            </div>
            <div className="mt-3 pt-2.5 border-t border-white/10 text-[11.5px] font-mono tabular-nums text-[#86EFAC]">
              {metrics.metadataMappedStores.toLocaleString()} mapped · {metrics.contentSampledStores.toLocaleString()} sampled
            </div>
          </div>

          <div className="rounded-xl bg-white border border-[#E5E7EB] p-5 flex flex-col justify-between">
            <div>
              <div className="text-[11.5px] font-medium text-[#6D28D9]">Coverage Accuracy</div>
              <div className="text-[24px] font-semibold font-mono tabular-nums text-[#6D28D9] mt-1.5">
                {metrics.hour <= 2 ? 'Pending' : `${metrics.day1RecallPct}% found`}
              </div>
              <p className="text-[12.5px] text-[#4B5563] mt-2 leading-relaxed">
                Sensitive data and stores surfaced by Day-1 micro-sampling benchmarked against the Day 2–14 full scan.
              </p>
            </div>
            <div className="mt-3 pt-2.5 border-t border-[#F3F4F6] text-[11.5px] text-[#6B7280]">
              Target: to be set after full-scan run
            </div>
          </div>

          <div className="rounded-xl bg-white border border-[#E5E7EB] p-5 flex flex-col justify-between">
            <div>
              <div className="text-[11.5px] font-medium text-[#047857]">Category Misses</div>
              <div className="text-[24px] font-semibold font-mono tabular-nums text-[#111827] mt-1.5">
                {activeCategoryCount} / {TRACKED_CATEGORIES.length} classes
              </div>
              <p className="text-[12px] text-[#4B5563] mt-2 leading-relaxed">
                Checks each sensitive category so sampling does not catch PCI while missing PII or PHI:
              </p>
              <div className="mt-2 flex flex-wrap gap-x-2.5 gap-y-1 text-[11.5px]">
                {categoryCoverage.map((cat) => (
                  <span
                    key={cat.id}
                    className={
                      cat.active
                        ? 'text-[#059669] font-medium'
                        : 'text-[#9CA3AF]'
                    }
                  >
                    {cat.active ? '✓' : '·'} {cat.label}
                  </span>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('dataclasses')}
              className="mt-3 pt-2.5 border-t border-[#F3F4F6] text-[12px] font-medium text-[#6D28D9] hover:text-[#5B21B6] inline-flex items-center gap-1 text-left"
            >
              <span>Inspect Data Classes</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="rounded-xl bg-white border border-[#E5E7EB] p-5 flex flex-col justify-between">
            <div>
              <div className="text-[11.5px] font-medium text-[#6D28D9]">False Negatives</div>
              <div className="text-[24px] font-semibold text-[#111827] mt-1.5">
                {metrics.hour < 24
                  ? 'Pending full scan'
                  : pools.exploration === 0
                  ? 'Unbounded'
                  : 'Spot-Check audited'}
              </div>
              <p className="text-[12.5px] text-[#4B5563] mt-2 leading-relaxed">
                Stores where sensitive data exists but micro-sampling found nothing — audited once the Day 2–14 full scan finishes.
              </p>
            </div>
            <div className="mt-3 pt-2.5 border-t border-[#F3F4F6] text-[11.5px] text-[#6B7280]">
              Target: to be set post-benchmark
            </div>
          </div>
        </div>
      </section>

      {/* 5. Discovery Coverage & Explicit Assumptions with References */}
      <section className="space-y-4">
        <div>
          <h3 className="text-[15.5px] font-semibold text-[#111827]">
            Discovery Coverage &amp; Assumptions
          </h3>
          <p className="text-[12.5px] text-[#6B7280] mt-0.5">
            What Metadata Map scored, what Highest-Risk First and Spot-Check proved, and what was left for Day 2+
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 flex flex-col justify-between space-y-3">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[14px] font-semibold text-[#111827] flex items-center gap-2">
                  <Database className="w-4 h-4 text-[#2563EB]" />
                  1. Metadata Map (100% Estate Mapped)
                </span>
                <span className="font-mono text-[12px] font-semibold text-[#2563EB] tabular-nums">
                  {metrics.metadataMappedStores.toLocaleString()} stores
                </span>
              </div>
              <p className="text-[13px] text-[#4B5563] leading-relaxed">
                Every cloud account, SaaS tenant, and warehouse is inventoried in Hours 0–2 using
                public ACLs, IAM reachability, encryption gaps, and naming signals.
              </p>
              <div className="pt-2 border-t border-[#F3F4F6] text-[12px] text-[#6B7280]">
                <span className="font-semibold text-[#374151]">Assumption: </span>
                Metadata Map signals flag likely exposure, not payload sensitivity; empty public
                buckets score high until content sampling checks them.
              </div>
            </div>
            <div>
              <button
                type="button"
                onClick={() => onNavigate('datastores')}
                className="text-[12.5px] font-medium text-[#6D28D9] hover:text-[#5B21B6] inline-flex items-center gap-1"
              >
                <span>Open Datastores Inventory</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 flex flex-col justify-between space-y-3">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[14px] font-semibold text-[#111827] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[#6D28D9]" />
                  2. Highest-Risk First (Content Micro-Sampling)
                </span>
                <span className="font-mono text-[12px] font-semibold text-[#6D28D9] tabular-nums">
                  {microSampledCount} sampled · {fullDepthCount} full-depth
                </span>
              </div>
              <p className="text-[13px] text-[#4B5563] leading-relaxed">
                {pools.exploitation}% of workers inspect column headers and 250–1,000 rows per store,
                confirming sensitive PII, PCI, PHI, and keys in minutes instead of days.
              </p>
              <div className="pt-2 border-t border-[#F3F4F6] text-[12px] text-[#6B7280]">
                <span className="font-semibold text-[#374151]">Assumption: </span>
                Micro-sampling confirms high-density toxic findings for Day-1 triage; rare single-file
                records are captured during the Day 2–14 full pass.
              </div>
            </div>
            <div>
              <button
                type="button"
                onClick={() => onNavigate('command')}
                className="text-[12.5px] font-medium text-[#6D28D9] hover:text-[#5B21B6] inline-flex items-center gap-1"
              >
                <span>Triage Findings in Command Center</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 flex flex-col justify-between space-y-3">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[14px] font-semibold text-[#111827] flex items-center gap-2">
                  <Radar className="w-4 h-4 text-[#7C3AED]" />
                  3. Spot-Check (Private &amp; Untagged Stores)
                </span>
                <span className="font-mono text-[12px] font-semibold text-[#059669] tabular-nums">
                  ±{metrics.residualBoundPct}% unscanned bound
                </span>
              </div>
              <p className="text-[13px] text-[#4B5563] leading-relaxed">
                {pools.exploration}% of workers sample seemingly &ldquo;private&rdquo; or untagged
                cohorts across accounts and regions—bounding the max share of unscanned stores likely
                to contain hidden toxic risk.
              </p>
              <div className="pt-2 border-t border-[#F3F4F6] text-[12px] text-[#6B7280]">
                <span className="font-semibold text-[#374151]">Live Finding: </span>
                {canaryPromoted
                  ? 'Spot-Check hit 410K unmasked SSNs in a dev-tagged bucket and promoted 14 sibling Terraform stores.'
                  : 'If a Spot-Check probe hits sensitive data, sibling IAM/Terraform stores move into Highest-Risk First.'}
              </div>
            </div>
            <div>
              <button
                type="button"
                onClick={() => onNavigate('queue')}
                className="text-[12.5px] font-medium text-[#6D28D9] hover:text-[#5B21B6] inline-flex items-center gap-1"
              >
                <span>Adjust Split in Decision Queue</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 flex flex-col justify-between space-y-3">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[14px] font-semibold text-[#111827] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#059669]" />
                  4. Not Yet Looked At (Day 2+ Queue)
                </span>
                <span className="font-mono text-[12px] font-semibold text-[#374151] tabular-nums">
                  {notYetLookedAtCount.toLocaleString()} deferred
                </span>
              </div>
              <p className="text-[13px] text-[#4B5563] leading-relaxed">
                {notYetLookedAtCount.toLocaleString()} encrypted private stores and cold archives wait
                for Day 2+ background scanning. Large log lakes (142M+ objects) cap at 1,000 objects
                on Day 1 so they cannot starve smaller buckets.
              </p>
              <div className="pt-2 border-t border-[#F3F4F6] text-[12px] text-[#6B7280]">
                <span className="font-semibold text-[#374151]">Production Guardrail: </span>
                Database inspection routes to read-replicas with automatic latency back-off to protect
                live workloads.
              </div>
            </div>
            <div>
              <button
                type="button"
                onClick={() => onNavigate('connectors')}
                className="text-[12.5px] font-medium text-[#6D28D9] hover:text-[#5B21B6] inline-flex items-center gap-1"
              >
                <span>Review Connectors &amp; Permissions</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Printable / Copyable Memo */}
      <section className="bg-white border border-[#E5E7EB] rounded-xl p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#059669]" />
            <h3 className="text-[14.5px] font-semibold text-[#111827]">
              Executive Summary Text
            </h3>
          </div>
          <span className="text-[12px] text-[#6B7280]">Auto-updates with simulation state</span>
        </div>
        <pre className="p-4 rounded-lg bg-[#FAFAFB] border border-[#E5E7EB] text-[12.5px] font-mono text-[#1F2937] whitespace-pre-wrap leading-relaxed">
          {boardMemoText}
        </pre>
      </section>
    </div>
  );
}
