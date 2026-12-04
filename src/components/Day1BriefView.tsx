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
  ticketedIds,
  remediatedIds,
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
  const unscannedStoresCount = Math.max(
    0,
    metrics.totalEstateStores - metrics.contentSampledStores
  );

  // Business value computations derived from live simulation state
  const uniqueUserActions = new Set([...ticketedIds, ...remediatedIds]).size;
  const baselineActions = metrics.hour >= 12 ? 12 : metrics.hour >= 6 ? 4 : 0;
  const activeMitigations = metrics.hour <= 2 ? 0 : Math.min(metrics.verifiedToxicCount, baselineActions + uniqueUserActions);
  const baseBlastRadiusM = metrics.hour <= 2 ? 0 : Number((metrics.verifiedToxicCount * 0.68).toFixed(1));
  const reducedBlastRadiusM = metrics.hour <= 2 ? 0 : Number((activeMitigations * 0.68).toFixed(1));

  const complianceDomains = [
    {
      framework: 'PCI-DSS 4.0',
      scope: 'Payments & Billing (S3 + Snowflake)',
      status:
        metrics.hour <= 2
          ? 'Mapping Scope'
          : remediatedIds.includes('ds-s3-billing')
          ? 'Exposure Mitigated'
          : '2 Toxic Findings Open',
      tone:
        metrics.hour <= 2
          ? 'neutral'
          : remediatedIds.includes('ds-s3-billing')
          ? 'ok'
          : 'warn',
      evidence:
        metrics.hour <= 2
          ? 'Control-plane ACL audit complete'
          : '872.5K PANs verified via micro-sampling; Jira/S3 lock available',
    },
    {
      framework: 'HIPAA Security Rule',
      scope: 'Healthcare Claims SMB & RDS',
      status:
        metrics.hour >= 8
          ? 'Pinned · Verified'
          : 'Queued in 5% Lane',
      tone: metrics.hour >= 8 ? 'ok' : 'neutral',
      evidence:
        metrics.hour >= 8
          ? '771.4K ICD-10 & SSN records scoped; ACL remediation queued'
          : 'Scheduled for Hour 8 fast-lane sampling',
    },
    {
      framework: 'M&A Day-1 Diligence',
      scope: 'FinPay AWS Org & Snowflake Ledger',
      status: pinnedScopes.some((p) => p.id === 'pin-finpay')
        ? metrics.hour >= 6
          ? 'Diligence Verified'
          : 'In 5% Fast Lane'
        : 'Not Pinned',
      tone:
        pinnedScopes.some((p) => p.id === 'pin-finpay') && metrics.hour >= 6
          ? 'ok'
          : 'neutral',
      evidence:
        metrics.hour >= 6
          ? '318.9K EU IBANs + RSA keys surfaced on PUBLIC role before close'
          : 'Prioritized ahead of general estate backlog',
    },
    {
      framework: 'Corporate IP & GDPR',
      scope: 'SharePoint, Box & EU Tenant',
      status: metrics.hour >= 5 ? 'External Shares Flagged' : 'Control-Plane Mapped',
      tone: metrics.hour >= 5 ? 'warn' : 'neutral',
      evidence:
        metrics.hour >= 5
          ? '12.4K patent docs & 561.4K payroll files traced to external links'
          : 'Sharing permissions inventoried across M365',
    },
  ];

  const boardMemoText = `BOARD CYBERSECURITY & DATA RISK BRIEF — DAY 1 (HOUR ${metrics.hour}/24)
1. Executive Posture & Business Impact
• Estate Coverage: ${metrics.metadataMappedStores.toLocaleString()} / ${metrics.totalEstateStores.toLocaleString()} data stores inventoried (control-plane sweep complete in 2 hours vs. 14-day blind wait).
• Material Risk Identified: ${metrics.verifiedToxicCount} verified toxic exposures (~$${baseBlastRadiusM}M estimated breach exposure) confirmed via payload sampling; ${activeMitigations} immediate remediation/ticket actions executed ($${reducedBlastRadiusM}M exposure addressed).
• Compliance Readiness: PCI-DSS, HIPAA, and FinPay M&A diligence boundaries prioritized without production DB impact (read-replica & rate-limit guardrails active).

2. Discovery Confidence & Explicit Assumptions
• What Was Inspected (100% Metadata): All ${metrics.totalEstateStores.toLocaleString()} stores evaluated for public ACLs, IAM breadth, cross-account trust, and naming signals.
• What Was Sampled (${metrics.contentSampledStores.toLocaleString()} Stores): Top-exposure stores (${pools.exploitation}% pool) and pinned scopes (${pools.override}% pool) verified via stratified micro-sampling (>95% confidence). Micro-sampled findings accelerate triage; full-depth classification continues in the background.
• Blind-Spot Bounding (${pools.exploration}% Canaries): Statistical canary probes across private/untagged accounts bound residual risk at ±${metrics.residualBoundPct}%${canaryPromoted ? ' (caught & promoted 14 shadow-prod Terraform stores)' : ''}.
• Not Yet Deep-Scanned: ${unscannedStoresCount.toLocaleString()} lower-exposure/cold stores and 480 TB mega-store log lakes (capped at 1,000-object Day-1 fairness quota) remain scheduled for Day 2–14 full enumeration.`;

  const handleCopy = () => {
    navigator.clipboard?.writeText(boardMemoText).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Top Board Value Banner */}
      <section className="bg-white border border-[#E5E7EB] rounded-xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#F3F4F6]">
          <div className="max-w-2xl">
            <div className="text-[12px] font-medium text-[#6D28D9]">
              Board &amp; Audit Committee Readout · Hour {metrics.hour} Snapshot
            </div>
            <h2 className="text-[20px] font-semibold text-[#111827] tracking-tight mt-1">
              Day-1 Executive Risk &amp; Compliance Brief
            </h2>
            <p className="text-[13.5px] text-[#4B5563] mt-1 leading-relaxed">
              Translating adaptive discovery into board-level risk visibility, compliance adherence,
              and explicit coverage assumptions—without waiting 14 days for exhaustive scans.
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

        {/* 4 Business Value KPIs for the Board */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-5">
          <div className="p-4 rounded-xl bg-[#FAFAFB] border border-[#E5E7EB]">
            <div className="text-[12px] text-[#6B7280]">Material Exposure Identified</div>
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
            <div className="text-[12px] text-[#6B7280]">Time-to-Board-Visibility</div>
            <div className="text-[26px] font-semibold font-mono tabular-nums text-[#6D28D9] mt-1">
              {metrics.hour <= 2 ? '2 hrs' : `${metrics.timeToFirstCriticalHrs} hrs`}
            </div>
            <div className="text-[12px] text-[#4B5563] mt-1">
              93% faster than 14-day blind FIFO scan
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#FAFAFB] border border-[#E5E7EB]">
            <div className="text-[12px] text-[#6B7280]">Residual Uncertainty Bound</div>
            <div className="text-[26px] font-semibold font-mono tabular-nums text-[#111827] mt-1">
              ±{metrics.residualBoundPct}%
            </div>
            <div className="text-[12px] text-[#4B5563] mt-1">
              {pools.exploration > 0
                ? `${pools.exploration}% canary sampling active`
                : 'Canaries off — blind spots unbounded'}
            </div>
          </div>
        </div>
      </section>

      {/* Compliance & Audit Readiness Table */}
      <section className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#F3F4F6] flex items-center justify-between gap-4">
          <div>
            <h3 className="text-[15px] font-semibold text-[#111827]">
              Regulatory Compliance &amp; Strategic Mandate Adherence
            </h3>
            <p className="text-[12.5px] text-[#6B7280] mt-0.5">
              How Day-1 adaptive discovery maps to board-tracked compliance and M&amp;A obligations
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
                <th className="py-3 px-5">Board-Ready Evidence</th>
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

      {/* Discovery Confidence, Coverage & Explicit Assumptions */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-[15.5px] font-semibold text-[#111827]">
              Why You Can Trust These Numbers: Discovery Coverage &amp; Assumptions
            </h3>
            <p className="text-[12.5px] text-[#6B7280] mt-0.5">
              Explicit breakdown of what metadata proved, what micro-sampling &amp; canaries caught,
              and what was intentionally deferred
            </p>
          </div>
        </div>

        {pools.exploration === 0 && (
          <div className="rounded-xl border border-[#FCA5A5] bg-[#FEF2F2] px-4 py-3 flex items-start gap-3 text-[13px] text-[#991B1B]">
            <AlertTriangle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold">Board Caveat — Canaries Disabled: </span>
              With 0% allocated to Exploration Canaries, unscanned private and untagged accounts
              have no statistical sample bound (±{metrics.residualBoundPct}%). Re-enable the 10%
              canary pool before presenting estate-wide confidence.
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Card 1: Control-Plane Metadata */}
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[14px] font-semibold text-[#111827] flex items-center gap-2">
                <Database className="w-4 h-4 text-[#2563EB]" />
                1. Control-Plane Metadata (100% Mapped)
              </span>
              <span className="font-mono text-[12px] font-semibold text-[#2563EB] tabular-nums">
                {metrics.metadataMappedStores.toLocaleString()} stores
              </span>
            </div>
            <p className="text-[13px] text-[#4B5563] leading-relaxed">
              Every cloud account, SaaS tenant, and warehouse was inventoried via zero-copy APIs in
              Hours 0–2. Exposure scores reflect public ACLs, IAM breadth, cross-account trusts,
              encryption gaps, and naming entropy for untagged stores.
            </p>
            <div className="pt-2 border-t border-[#F3F4F6] text-[12px] text-[#6B7280]">
              <span className="font-semibold text-[#374151]">Assumption: </span>
              Cloud control-plane metadata accurately reflects current network/IAM reachability; an
              empty public bucket scores high in Phase 1 until micro-sampling verifies payload.
            </div>
          </div>

          {/* Card 2: Micro-Sampling Verification */}
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[14px] font-semibold text-[#111827] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#6D28D9]" />
                2. Micro-Sampling &amp; Early-Exit Verification
              </span>
              <span className="font-mono text-[12px] font-semibold text-[#6D28D9] tabular-nums">
                {microSampledCount} sampled · {fullDepthCount} full-depth
              </span>
            </div>
            <p className="text-[13px] text-[#4B5563] leading-relaxed">
              {pools.exploitation}% of workers inspect schemas, column names, and 250–1,000
              stratified rows across first/middle/last blocks—achieving &gt;95% sensitivity
              confidence in seconds instead of days.
            </p>
            <div className="pt-2 border-t border-[#F3F4F6] text-[12px] text-[#6B7280]">
              <span className="font-semibold text-[#374151]">Assumption: </span>
              Sampling proves presence of high-density PII/PCI/secrets for Day-1 triage, not
              exhaustive row counts. Rare single-file anomalies are caught by the Day 2–14 full pass.
            </div>
          </div>

          {/* Card 3: Canary Blind-Spot Bounding */}
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[14px] font-semibold text-[#111827] flex items-center gap-2">
                <Radar className="w-4 h-4 text-[#7C3AED]" />
                3. Stratified Canaries &amp; Shadow-Prod Catch
              </span>
              <span className="font-mono text-[12px] font-semibold text-[#059669] tabular-nums">
                ±{metrics.residualBoundPct}% residual bound
              </span>
            </div>
            <p className="text-[13px] text-[#4B5563] leading-relaxed">
              {pools.exploration}% of workers continuously probe seemingly &ldquo;private&rdquo; or
              untagged cohorts stratified by account, region, and engine—so unseen blind spots are
              statistically bounded rather than ignored.
            </p>
            <div className="pt-2 border-t border-[#F3F4F6] text-[12px] text-[#6B7280]">
              <span className="font-semibold text-[#374151]">Live Finding: </span>
              {canaryPromoted
                ? 'Canary probe caught 410K unmasked SSNs in a `dev`-tagged bucket and auto-promoted 14 sibling Terraform stores.'
                : 'Closed-loop promotion automatically elevates sibling IAM/Terraform cohorts if a canary probe hits sensitive data.'}
            </div>
          </div>

          {/* Card 4: What We Didn't Deep-Scan Yet (Scope Exclusions) */}
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[14px] font-semibold text-[#111827] flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#059669]" />
                4. What We Didn&apos;t Deep-Scan Yet (Day 2+ Queue)
              </span>
              <span className="font-mono text-[12px] font-semibold text-[#374151] tabular-nums">
                {unscannedStoresCount.toLocaleString()} deferred
              </span>
            </div>
            <p className="text-[13px] text-[#4B5563] leading-relaxed">
              {unscannedStoresCount.toLocaleString()} low-exposure, encrypted private stores and
              cold archives are queued for background enumeration. Mega-stores (142M+ objects) are
              capped at a 2-minute / 1,000-object Day-1 fairness quota.
            </p>
            <div className="pt-2 border-t border-[#F3F4F6] text-[12px] text-[#6B7280]">
              <span className="font-semibold text-[#374151]">Guardrail Guarantee: </span>
              Production databases route exclusively to read-replicas with dynamic latency back-off,
              ensuring zero customer-facing IOPS impact during Day-1 discovery.
            </div>
          </div>
        </div>
      </section>

      {/* Printable / Copyable Board Memo */}
      <section className="bg-white border border-[#E5E7EB] rounded-xl p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#059669]" />
            <h3 className="text-[14.5px] font-semibold text-[#111827]">
              Board Packet Summary Text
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
