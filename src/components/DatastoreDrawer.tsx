import React, { useState } from 'react';
import {
  CheckCircle2,
  Globe,
  Lock,
  MessageSquare,
  Sparkles,
  Tag,
  ThumbsDown,
  ThumbsUp,
  Ticket,
  X,
} from 'lucide-react';
import {
  canRemediateStoreInPlace,
  getConnectorForEngine,
  getStoreScanState,
} from '../engine/simulation';
import {
  DatastoreItem,
  Day1Metrics,
  EstateConnector,
  ItsmConfig,
  PinnedScope,
  PoolAllocation,
} from '../types/cyera';
import { EngineTile } from './CyeraIcons';

interface DatastoreDrawerProps {
  store: DatastoreItem | null;
  metrics: Day1Metrics;
  pools: PoolAllocation;
  pinnedScopes: PinnedScope[];
  canaryPromoted: boolean;
  ticketedIds: string[];
  remediatedIds: string[];
  connectors: EstateConnector[];
  itsmConfig: ItsmConfig;
  onUpgradeConnector: (connectorId: string) => void;
  onClose: () => void;
  onAction: (storeId: string, actionName: string, kind: 'ticket' | 'remediate') => void;
}

export function DatastoreDrawer({
  store,
  metrics,
  pools,
  pinnedScopes,
  canaryPromoted,
  ticketedIds,
  remediatedIds,
  connectors,
  itsmConfig,
  onUpgradeConnector,
  onClose,
  onAction,
}: DatastoreDrawerProps) {
  const [feedback, setFeedback] = useState<Record<string, 'up' | 'down'>>({});
  const [completedActions, setCompletedActions] = useState<Record<string, string[]>>({});

  if (!store) return null;

  const scan = getStoreScanState(store, metrics.hour, pools, pinnedScopes, canaryPromoted);
  const storeDoneActions = completedActions[store.id] || [];
  const isTicketed = ticketedIds.includes(store.id);
  const isRemediated = remediatedIds.includes(store.id);
  const connector = getConnectorForEngine(store.engine, connectors);
  const canWriteInPlace = canRemediateStoreInPlace(store.engine, connectors);

  const triggerAction = (label: string, kind: 'ticket' | 'remediate') => {
    setCompletedActions((prev) => ({
      ...prev,
      [store.id]: Array.from(new Set([...(prev[store.id] || []), label])),
    }));
    onAction(store.id, label, kind);
  };

  const REMEDIATION_BUTTONS: {
    label: string;
    kind: 'ticket' | 'remediate';
    icon: React.ComponentType<{ className?: string }>;
    iconBg: string;
    iconColor: string;
  }[] = [
    {
      label: 'Create Jira Ticket',
      kind: 'ticket',
      icon: Ticket,
      iconBg: 'bg-[#EFF6FF]',
      iconColor: 'text-[#2563EB]',
    },
    {
      label: 'Apply Sensitivity Label',
      kind: 'remediate',
      icon: Tag,
      iconBg: 'bg-[#F3F4F6]',
      iconColor: 'text-[#374151]',
    },
    {
      label: 'Disable Public Access',
      kind: 'remediate',
      icon: Globe,
      iconBg: 'bg-[#F3F4F6]',
      iconColor: 'text-[#374151]',
    },
    {
      label: 'Enforce Encryption - S3',
      kind: 'remediate',
      icon: Lock,
      iconBg: 'bg-[#FEF2F2]',
      iconColor: 'text-[#DC2626]',
    },
    {
      label: 'Send Slack',
      kind: 'ticket',
      icon: MessageSquare,
      iconBg: 'bg-[#F5F3FF]',
      iconColor: 'text-[#7C3AED]',
    },
    {
      label: 'ServiceNow ticket',
      kind: 'ticket',
      icon: Ticket,
      iconBg: 'bg-[#ECFDF5]',
      iconColor: 'text-[#059669]',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/25"
      role="dialog"
      aria-modal="true"
      aria-label={`Inspect ${store.name}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[600px] bg-[#F7F8FA] h-full overflow-y-auto border-l border-[#E5E7EB] shadow-xl flex flex-col">
        {/* Sticky Drawer Header */}
        <div className="bg-white border-b border-[#E5E7EB] px-6 py-4 flex items-start justify-between gap-4 sticky top-0 z-10">
          <div className="flex items-center gap-3 min-w-0">
            <EngineTile engine={store.engine} />
            <div className="min-w-0">
              <h2 className="text-[16px] font-semibold text-[#111827] truncate">
                {store.name}
              </h2>
              <div className="text-[12.5px] text-[#6B7280] flex flex-wrap items-center gap-1.5 mt-0.5">
                <span>{store.businessUnit}</span>
                <span aria-hidden="true">·</span>
                <span>Owner: {store.owner}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{store.sizeLabel}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close datastore drawer"
            className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827] transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 pb-16 space-y-5">
          {/* Status Strip */}
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-4 grid grid-cols-3 gap-4 text-[12.5px]">
            <div>
              <div className="text-[#6B7280]">Verification Depth</div>
              <div className="font-semibold text-[#111827] mt-1">{scan.method}</div>
            </div>
            <div>
              <div className="text-[#6B7280]">Priority Driver</div>
              <div className="font-semibold text-[#5B21B6] mt-1">{store.driver}</div>
            </div>
            <div>
              <div className="text-[#6B7280]">Exposure &amp; Confidence</div>
              <div className="font-semibold font-mono tabular-nums text-[#111827] mt-1">
                {store.exposureScore}/100 · {store.confidencePct}%
              </div>
            </div>
          </div>

          {/* Issue Summary AI Card (Exact match to Screenshot 2) */}
          <div className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#F3F4F6] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="text-[15px] font-semibold text-[#111827]">
                  Issue Summary
                </span>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F5F3FF] border border-[#DDD6FE] text-[#7C3AED] text-[12px] font-medium">
                  <Sparkles className="w-3 h-3" />
                  AI
                </span>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Summary helpful"
                  onClick={() => setFeedback((f) => ({ ...f, [store.id]: 'up' }))}
                  className={`p-1.5 rounded-md transition-colors ${
                    feedback[store.id] === 'up'
                      ? 'bg-[#ECFDF5] text-[#059669]'
                      : 'text-[#6B7280] hover:bg-[#F3F4F6]'
                  }`}
                >
                  <ThumbsUp className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Summary not helpful"
                  onClick={() => setFeedback((f) => ({ ...f, [store.id]: 'down' }))}
                  className={`p-1.5 rounded-md transition-colors ${
                    feedback[store.id] === 'down'
                      ? 'bg-[#FEF2F2] text-[#DC2626]'
                      : 'text-[#6B7280] hover:bg-[#F3F4F6]'
                  }`}
                >
                  <ThumbsDown className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="px-5 py-4 text-[14px] text-[#374151] leading-relaxed">
              {store.aiSummary}
            </div>
          </div>

          {/* Explainable Micro-Sampling & Prioritization Rationale */}
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[14.5px] font-semibold text-[#111827]">
                Explainable Prioritization &amp; Micro-Sampling Trace
              </h3>
              <span className="text-[11.5px] font-mono text-[#6B7280]">
                {store.objectCountLabel}
              </span>
            </div>

            <div className="p-3 rounded-lg bg-[#FAFAFB] border border-[#E5E7EB] text-[12.5px] text-[#374151]">
              <span className="font-semibold text-[#111827]">Sampling Execution: </span>
              {store.sampleSliceSummary}
            </div>

            <ul className="space-y-2 text-[13px] text-[#374151]">
              {store.rationalePoints.map((pt, idx) => (
                <li key={idx} className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#F5F3FF] text-[#6D28D9] text-[11px] font-mono font-semibold flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span>{pt}</span>
                </li>
              ))}
            </ul>

            {store.dataClasses.length > 0 && (
              <div className="pt-2 border-t border-[#F3F4F6] flex flex-wrap items-center gap-2">
                <span className="text-[12px] text-[#6B7280]">Detected Classes:</span>
                {store.dataClasses.map((dc) => (
                  <span
                    key={dc}
                    className="px-2.5 py-0.5 rounded-md border border-[#E5E7EB] bg-white text-[12px] font-medium text-[#111827]"
                  >
                    {dc}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Remediation Actions (Exact visual language from Screenshot 1) */}
          <div className="bg-white border border-[#E5E7EB] rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-[14.5px] font-semibold text-[#111827]">
                  Remediation &amp; Routing Actions
                </h3>
                <p className="text-[12px] text-[#6B7280]">
                  Push verified findings directly to owners or enforce posture controls
                </p>
              </div>
              {(isTicketed || isRemediated) && (
                <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#059669]">
                  <CheckCircle2 className="w-4 h-4" />
                  Action Logged
                </span>
              )}
            </div>

            {!canWriteInPlace && connector && (
              <div className="mb-3 rounded-lg border border-[#DBEAFE] bg-[#EFF6FF]/70 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#1E3A8A]">
                <div className="flex items-center gap-2 min-w-0">
                  <Lock className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                  <span>
                    <strong>{connector.name}</strong> is in Read-Only mode — route via Jira (
                    {itsmConfig.jiraProjectKey}) / ServiceNow or grant write scope.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onUpgradeConnector(connector.id)}
                  className="font-semibold text-[#5B21B6] hover:text-[#4C1D95] underline underline-offset-2 whitespace-nowrap"
                >
                  Upgrade to Full Access
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {REMEDIATION_BUTTONS.map((btn) => {
                const Icon = btn.icon;
                const done = storeDoneActions.includes(btn.label);
                const lockedByReadOnly = btn.kind === 'remediate' && !canWriteInPlace;
                const subLabel =
                  btn.label === 'Create Jira Ticket'
                    ? itsmConfig.jiraProjectKey
                    : btn.label === 'ServiceNow ticket'
                    ? itsmConfig.servicenowQueue
                    : lockedByReadOnly
                    ? 'Requires Full Access'
                    : null;

                return (
                  <button
                    key={btn.label}
                    type="button"
                    disabled={lockedByReadOnly}
                    aria-label={
                      lockedByReadOnly
                        ? `${btn.label} (Requires Full Access)`
                        : btn.label
                    }
                    onClick={() => triggerAction(btn.label, btn.kind)}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl border text-left transition-all shadow-[0_1px_2px_rgba(0,0,0,0.03)] ${
                      lockedByReadOnly
                        ? 'border-[#E5E7EB] bg-[#F9FAFB] text-[#9CA3AF] cursor-not-allowed'
                        : done
                        ? 'border-[#A7F3D0] bg-[#ECFDF5]/60 text-[#047857]'
                        : 'border-[#E5E7EB] bg-white hover:bg-[#F9FAFB] hover:border-[#D1D5DB] text-[#374151]'
                    }`}
                  >
                    <span
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                        lockedByReadOnly
                          ? 'bg-[#F3F4F6] text-[#9CA3AF]'
                          : done
                          ? 'bg-[#D1FAE5] text-[#059669]'
                          : `${btn.iconBg} ${btn.iconColor}`
                      }`}
                    >
                      {lockedByReadOnly ? (
                        <Lock className="w-3.5 h-3.5" />
                      ) : done ? (
                        <CheckCircle2 className="w-4 h-4" />
                      ) : (
                        <Icon className="w-4 h-4" />
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-medium truncate">
                        {done ? `${btn.label} · Sent` : btn.label}
                      </span>
                      {subLabel && (
                        <span className="block text-[11px] font-mono text-[#6B7280] truncate">
                          {subLabel}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
