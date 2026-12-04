import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  Database,
  Radar,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { getStoreScanState } from '../engine/simulation';
import {
  DatastoreItem,
  Day1Metrics,
  NavView,
  PinnedScope,
  PoolAllocation,
} from '../types/cyera';

interface Day1BriefViewProps {
  metrics: Day1Metrics;
  pools: PoolAllocation;
  pinnedScopes: PinnedScope[];
  canaryPromoted: boolean;
  datastores: DatastoreItem[];
  ticketedIds: string[];
  remediatedIds: string[];
  onNavigate: (nav: NavView) => void;
  onOpenPinModal: () => void;
}

export function Day1BriefView({
  metrics,
  pools,
  pinnedScopes,
  canaryPromoted,
  datastores,
  onNavigate,
  onOpenPinModal,
}: Day1BriefViewProps) {
  const [copied, setCopied] = useState(false);

  const states = datastores.map((store) => ({
    store,
    scan: getStoreScanState(store, metrics.hour, pools, pinnedScopes, canaryPromoted),
  }));

  const microSampledCount = states.filter((s) => s.scan.method === 'Micro-Sampled').length;
  const fullDepthCount = states.filter((s) => s.scan.method === 'Full-Depth Verified').length;
  const notYetLookedAtCount = Math.max(
    0,
    metrics.totalEstateStores - metrics.contentSampledStores
  );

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
    },
  ];

  const boardMemoText = `EXECUTIVE DATA RISK BRIEF — DAY 1 (HOUR ${metrics.hour}/24)
1. What Matters for the Board
• Verified now: ${metrics.verifiedToxicCount} confirmed toxic stores (~$${baseBlastRadiusM}M estimated breach exposure).
• Risk Addressed: ${activeMitigations} ticket/remediation actions taken (${metrics.actionRatePct}% action rate, ~$${reducedBlastRadiusM}M exposure addressed).
• Time-to-Visibility: ${metrics.hour <= 2 ? '2 hrs' : `${metrics.timeToFirstCriticalHrs} hrs`} vs. 14-day blind FIFO scan.
• Compliance Status: PCI-DSS, HIPAA, and FinPay M&A scopes prioritized with read-replica guardrails active.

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

  return (
    <div className="space-y-6">
      {/* Top Value Banner */}
      <section className="bg-white border border-[#E5E7EB] rounded-xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#F3F4F6]">
          <div className="max-w-2xl">
            <div className="text-[12px] font-medium text-[#6D28D9]">
              Executive Readout · Hour {metrics.hour} Snapshot
            </div>
            <h2 className="text-[20px] font-semibold text-[#111827] tracking-tight mt-1">
              Day-1 Executive Risk &amp; Compliance Brief
            </h2>
            <p className="text-[13.5px] text-[#4B5563] mt-1 leading-relaxed">
              Shows what we verified, what we guessed, and what we haven&apos;t looked at yet.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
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

        {/* 4 Business Value KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-5">
          <div className="p-4 rounded-xl bg-[#FAFAFB] border border-[#E5E7EB]">
            <div className="text-[12px] text-[#6B7280]">Exposure Verified Now</div>
            <div className="text-[26px] font-semibold font-mono tabular-nums text-[#111827] mt-1">
              ${baseBlastRadiusM}M
            </div>
            <div className="text-[12px] text-[#4B5563] mt-1">
              Across {metrics.verifiedToxicCount} verified toxic stores
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#FAFAFB] border border-[#E5E7EB]">
            <div className="text-[12px] text-[#6B7280]">Immediate Risk Addressed</div>
            <div className="text-[26px] font-semibold font-mono tabular-nums text-[#059669] mt-1">
              ${reducedBlastRadiusM}M
            </div>
            <div className="text-[12px] text-[#4B5563] mt-1">
              {activeMitigations} ticket/remediation actions ({metrics.actionRatePct}% rate)
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#FAFAFB] border border-[#E5E7EB]">
            <div className="text-[12px] text-[#6B7280]">Time-to-First-Critical</div>
            <div className="text-[26px] font-semibold font-mono tabular-nums text-[#6D28D9] mt-1">
              {metrics.hour <= 2 ? '2 hrs' : `${metrics.timeToFirstCriticalHrs} hrs`}
            </div>
            <div className="text-[12px] text-[#4B5563] mt-1">
              93% faster than 14-day blind scan
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#FAFAFB] border border-[#E5E7EB]">
            <div className="text-[12px] text-[#6B7280]">Uncertainty on Unscanned Estate</div>
            <div className="text-[26px] font-semibold font-mono tabular-nums text-[#111827] mt-1">
              ±{metrics.residualBoundPct}%
            </div>
            <div className="text-[12px] text-[#4B5563] mt-1">
              {pools.exploration > 0
                ? `Max share of unscanned stores with hidden risk`
                : 'Spot-Check off — unscanned estate unbounded'}
            </div>
          </div>
        </div>
      </section>

      {/* Compliance & Audit Readiness Table */}
      <section className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#F3F4F6] flex items-center justify-between gap-4">
          <div>
            <h3 className="text-[15px] font-semibold text-[#111827]">
              Regulatory Compliance &amp; Mandate Adherence
            </h3>
            <p className="text-[12.5px] text-[#6B7280] mt-0.5">
              How Day-1 discovery maps to compliance and M&amp;A audit boundaries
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
                <th className="py-3 px-5">Verified Evidence</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F4F6] text-[13px]">
              {complianceDomains.map((row) => (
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
                  <td className="py-3.5 px-5 text-[#4B5563]">{row.evidence}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Discovery Coverage & Explicit Assumptions */}
      <section className="space-y-4">
        <div>
          <h3 className="text-[15.5px] font-semibold text-[#111827]">
            Discovery Coverage &amp; Assumptions
          </h3>
          <p className="text-[12.5px] text-[#6B7280] mt-0.5">
            What Metadata Map scored, what Highest-Risk First and Spot-Check proved, and what was left for Day 2+
          </p>
        </div>

        {pools.exploration === 0 && (
          <div className="rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-3 flex items-start gap-3 text-[13px] text-[#991B1B]">
            <AlertTriangle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">Board Caveat — Spot-Check Disabled: </span>
              With 0% allocated to Spot-Check, unscanned private and untagged accounts have no
              sampled risk bound (±{metrics.residualBoundPct}%). Re-enable the 10% Spot-Check pool
              before claiming estate-wide confidence.
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 space-y-2.5">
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

          <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 space-y-2.5">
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

          <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 space-y-2.5">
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

          <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 space-y-2.5">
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
        </div>
      </section>

      {/* Printable / Copyable Memo */}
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
