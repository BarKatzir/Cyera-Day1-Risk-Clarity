import React, { useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Lock,
  Plus,
  Shield,
  ShieldCheck,
  Ticket,
  X,
} from 'lucide-react';
import { CANDIDATE_ONBOARDING_SOURCES } from '../data/seedData';
import {
  DatastoreItem,
  EstateConnector,
  ItsmConfig,
  ItsmProvider,
  ItsmTicketRecord,
  PermissionMode,
} from '../types/cyera';
import { EngineTile } from './CyeraIcons';

interface ConnectorsViewProps {
  connectors: EstateConnector[];
  onChangePermissionMode: (connectorId: string, mode: PermissionMode) => void;
  onAddConnector: (connector: EstateConnector) => void;
  itsmConfig: ItsmConfig;
  onUpdateItsmConfig: (patch: Partial<ItsmConfig>) => void;
  tickets: ItsmTicketRecord[];
  onCreateTestTicket: () => void;
  datastores: DatastoreItem[];
  onSelectStore: (store: DatastoreItem) => void;
}

export function ConnectorsView({
  connectors,
  onChangePermissionMode,
  onAddConnector,
  itsmConfig,
  onUpdateItsmConfig,
  tickets,
  onCreateTestTicket,
  datastores,
  onSelectStore,
}: ConnectorsViewProps) {
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [selectedSourceId, setSelectedSourceId] = useState(
    CANDIDATE_ONBOARDING_SOURCES[0].id
  );
  const [selectedMode, setSelectedMode] = useState<PermissionMode>('read-only');

  const connectedIds = new Set(connectors.map((c) => c.id));
  const availableSources = CANDIDATE_ONBOARDING_SOURCES.filter(
    (s) => !connectedIds.has(s.id)
  );
  const activeSource =
    availableSources.find((s) => s.id === selectedSourceId) || availableSources[0];

  const totalMappedStores = connectors.reduce((acc, c) => acc + c.storesMapped, 0);
  const readOnlyCount = connectors.filter((c) => c.permissionMode === 'read-only').length;
  const fullAccessCount = connectors.filter(
    (c) => c.permissionMode === 'full-remediation'
  ).length;

  const handleConfirmOnboarding = () => {
    if (!activeSource) return;
    onAddConnector({
      ...activeSource,
      permissionMode: selectedMode,
      status: 'Connected',
    });
    setOnboardingOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header & Summary KPIs */}
      <section className="bg-white border border-[#E5E7EB] rounded-xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#F3F4F6]">
          <div className="max-w-2xl">
            <h2 className="text-[19px] font-semibold text-[#111827] tracking-tight">
              Estate Connectors &amp; ITSM Integrations
            </h2>
            <p className="text-[13px] text-[#4B5563] mt-1 leading-relaxed">
              Onboard cloud &amp; SaaS repositories with least-privilege{' '}
              <span className="font-medium text-[#111827]">Read-Only Discovery</span> for Day-1
              speed, opt specific estates into{' '}
              <span className="font-medium text-[#111827]">Full Remediation</span>, and configure
              automated Jira or ServiceNow ticket routing.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              if (availableSources.length > 0) {
                setSelectedSourceId(availableSources[0].id);
              }
              setOnboardingOpen(true);
            }}
            disabled={availableSources.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] disabled:bg-[#D1D5DB] text-white text-[13px] font-medium transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>
              {availableSources.length > 0 ? 'Connect Data Source' : 'All Demo Sources Connected'}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-5">
          <div className="p-4 rounded-xl bg-[#FAFAFB] border border-[#E5E7EB]">
            <div className="text-[12px] text-[#6B7280]">Onboarded Data Estates</div>
            <div className="text-[22px] font-semibold font-mono tabular-nums text-[#111827] mt-1">
              {connectors.length} active
            </div>
            <div className="text-[12px] text-[#4B5563] mt-1 font-mono tabular-nums">
              {totalMappedStores.toLocaleString()} stores in discovery scope
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#FAFAFB] border border-[#E5E7EB]">
            <div className="text-[12px] text-[#6B7280]">Access Permission Split</div>
            <div className="text-[22px] font-semibold font-mono tabular-nums text-[#6D28D9] mt-1">
              {readOnlyCount} RO / {fullAccessCount} Full
            </div>
            <div className="text-[12px] text-[#4B5563] mt-1">
              Controls in-place write locks in Evidence Drawer
            </div>
          </div>

          <div className="p-4 rounded-xl bg-[#FAFAFB] border border-[#E5E7EB]">
            <div className="text-[12px] text-[#6B7280]">ITSM Ticket Routing</div>
            <div className="text-[22px] font-semibold font-mono tabular-nums text-[#059669] mt-1">
              {tickets.length} routed
            </div>
            <div className="text-[12px] text-[#4B5563] mt-1">
              Primary target:{' '}
              <span className="font-mono font-medium text-[#111827]">
                {itsmConfig.provider === 'jira'
                  ? `Jira (${itsmConfig.jiraProjectKey})`
                  : `ServiceNow (${itsmConfig.servicenowQueue})`}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Permission Trade-off Guidance */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white border border-[#E5E7EB] rounded-xl p-5">
          <div className="flex items-center gap-2 text-[14px] font-semibold text-[#111827]">
            <Shield className="w-4 h-4 text-[#2563EB]" />
            <span>Read-Only Discovery (Fast Day-1 Onboarding)</span>
          </div>
          <p className="text-[12.5px] text-[#4B5563] mt-2 leading-relaxed">
            Grants zero-copy control-plane &amp; read-only slice permissions only. Passes InfoSec
            procurement quickly so Phase 1 sweeps start on Day 1. Posture fixes route to engineering
            teams via Jira or ServiceNow tickets.
          </p>
        </div>

        <div className="bg-white border border-[#E5E7EB] rounded-xl p-5">
          <div className="flex items-center gap-2 text-[14px] font-semibold text-[#111827]">
            <ShieldCheck className="w-4 h-4 text-[#6D28D9]" />
            <span>Full Remediation Access (Write-Scoped)</span>
          </div>
          <p className="text-[12.5px] text-[#4B5563] mt-2 leading-relaxed">
            Adds narrow, auditable write scopes (public access block, external share revocation,
            sensitivity labels) so SecOps can remediate toxic exposures with one click directly from
            Cyera&apos;s Datastore Drawer.
          </p>
        </div>
      </section>

      {/* Cloud & SaaS Connectors Table / Cards */}
      <section className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#F3F4F6] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-[15px] font-semibold text-[#111827]">
              Cloud &amp; SaaS Data Store Connectors
            </h3>
            <p className="text-[12.5px] text-[#6B7280] mt-0.5">
              Switch any estate between Read-Only Discovery and Full Remediation to see live gating in
              the Datastore Drawer
            </p>
          </div>
        </div>

        <div className="divide-y divide-[#F3F4F6]">
          {connectors.map((conn) => {
            const isFull = conn.permissionMode === 'full-remediation';
            return (
              <div
                key={conn.id}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#FAFAFB] transition-colors"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <EngineTile engine={conn.engine} />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[14px] font-semibold text-[#111827]">
                        {conn.name}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#ECFDF5] text-[#059669] text-[11.5px] font-medium">
                        <CheckCircle2 className="w-3 h-3" />
                        {conn.status}
                      </span>
                      <span className="text-[12px] font-mono tabular-nums text-[#6B7280]">
                        {conn.storesMapped.toLocaleString()} stores · {conn.onboardingMinutes}m setup
                      </span>
                    </div>

                    <div className="text-[12.5px] text-[#4B5563] mt-0.5">
                      {conn.scopeDescription}
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      {conn.readOnlyScopes.map((scope) => (
                        <span
                          key={scope}
                          className="px-2 py-0.5 rounded border border-[#E5E7EB] bg-white text-[11px] font-mono text-[#374151]"
                        >
                          {scope}
                        </span>
                      ))}
                      {isFull ? (
                        conn.writeScopes.map((scope) => (
                          <span
                            key={scope}
                            className="px-2 py-0.5 rounded border border-[#DDD6FE] bg-[#F5F3FF] text-[11px] font-mono text-[#5B21B6]"
                          >
                            + {scope}
                          </span>
                        ))
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#F3F4F6] text-[11px] text-[#6B7280]">
                          <Lock className="w-3 h-3" />
                          Write scopes withheld (tickets only)
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Permission Mode Toggle */}
                <div
                  role="group"
                  aria-label={`Permission mode for ${conn.name}`}
                  className="flex items-center bg-[#F3F4F6] p-1 rounded-lg border border-[#E5E7EB] shrink-0 self-start lg:self-center"
                >
                  <button
                    type="button"
                    onClick={() => onChangePermissionMode(conn.id, 'read-only')}
                    className={`px-3 py-1.5 text-[12px] font-medium rounded-md transition-colors whitespace-nowrap ${
                      !isFull
                        ? 'bg-white text-[#111827] shadow-xs'
                        : 'text-[#6B7280] hover:text-[#111827]'
                    }`}
                  >
                    Read-Only
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangePermissionMode(conn.id, 'full-remediation')}
                    className={`px-3 py-1.5 text-[12px] font-medium rounded-md transition-colors whitespace-nowrap ${
                      isFull
                        ? 'bg-white text-[#5B21B6] shadow-xs'
                        : 'text-[#6B7280] hover:text-[#111827]'
                    }`}
                  >
                    Full Remediation
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* ITSM & Ticketing Integration Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* ITSM Settings */}
        <div className="lg:col-span-5 bg-white border border-[#E5E7EB] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-[15px] font-semibold text-[#111827]">
                ITSM &amp; Escalation Routing
              </h3>
              <p className="text-[12px] text-[#6B7280] mt-0.5">
                Configure Jira Cloud &amp; ServiceNow ticket creation
              </p>
            </div>
            <span className="px-2.5 py-0.5 rounded-md bg-[#ECFDF5] text-[#059669] text-[11.5px] font-medium">
              Connected
            </span>
          </div>

          <div className="space-y-3.5 text-[13px]">
            <div>
              <span className="block text-[12px] font-medium text-[#374151] mb-1.5">
                Default ITSM Target
              </span>
              <div className="grid grid-cols-2 gap-2">
                {(['jira', 'servicenow'] as ItsmProvider[]).map((prov) => {
                  const active = itsmConfig.provider === prov;
                  return (
                    <button
                      key={prov}
                      type="button"
                      onClick={() => onUpdateItsmConfig({ provider: prov })}
                      className={`px-3 py-2 rounded-lg border text-[12.5px] font-medium text-left transition-colors ${
                        active
                          ? 'border-[#6D28D9] bg-[#F5F3FF] text-[#5B21B6]'
                          : 'border-[#E5E7EB] bg-white text-[#374151] hover:bg-[#F9FAFB]'
                      }`}
                    >
                      {prov === 'jira' ? 'Jira Cloud' : 'ServiceNow ITSM'}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-[12px] font-medium text-[#374151] mb-1">
                  Jira Project Key
                </span>
                <input
                  type="text"
                  value={itsmConfig.jiraProjectKey}
                  onChange={(e) => onUpdateItsmConfig({ jiraProjectKey: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-lg border border-[#E5E7EB] font-mono text-[12.5px] text-[#111827] focus:outline-none focus:border-[#6D28D9]"
                />
              </label>

              <label className="block">
                <span className="block text-[12px] font-medium text-[#374151] mb-1">
                  ServiceNow Queue
                </span>
                <input
                  type="text"
                  value={itsmConfig.servicenowQueue}
                  onChange={(e) => onUpdateItsmConfig({ servicenowQueue: e.target.value })}
                  className="w-full px-3 py-1.5 rounded-lg border border-[#E5E7EB] font-mono text-[12.5px] text-[#111827] focus:outline-none focus:border-[#6D28D9]"
                />
              </label>
            </div>

            <label className="block">
              <span className="block text-[12px] font-medium text-[#374151] mb-1">
                Auto-Ticket Policy
              </span>
              <select
                value={itsmConfig.autoTicketPolicy}
                onChange={(e) =>
                  onUpdateItsmConfig({
                    autoTicketPolicy: e.target.value as ItsmConfig['autoTicketPolicy'],
                  })
                }
                className="w-full px-3 py-2 rounded-lg border border-[#E5E7EB] bg-white text-[12.5px] text-[#111827] focus:outline-none focus:border-[#6D28D9]"
              >
                <option value="critical-only">
                  Auto-open P1 ticket for Verified Critical Toxic Exposures
                </option>
                <option value="all-toxic">
                  Auto-open ticket for all Micro-Sampled Toxic Findings
                </option>
                <option value="manual">Manual SecOps triage only</option>
              </select>
            </label>

            <label className="block">
              <span className="block text-[12px] font-medium text-[#374151] mb-1">
                Owner Attribution Rule
              </span>
              <select
                value={itsmConfig.ownerRoutingRule}
                onChange={(e) =>
                  onUpdateItsmConfig({
                    ownerRoutingRule: e.target.value as ItsmConfig['ownerRoutingRule'],
                  })
                }
                className="w-full px-3 py-2 rounded-lg border border-[#E5E7EB] bg-white text-[12.5px] text-[#111827] focus:outline-none focus:border-[#6D28D9]"
              >
                <option value="tag-then-iam">
                  Cloud Owner Tag -&gt; IAM Principal -&gt; BU Lead
                </option>
                <option value="bu-lead">Route to Business Unit Security Champion</option>
                <option value="manual-triage">Route to Central SecOps Queue</option>
              </select>
            </label>

            <div className="pt-2 border-t border-[#F3F4F6] flex items-center justify-between gap-3">
              <div>
                <div className="text-[12.5px] font-medium text-[#111827]">
                  Slack Escalation Channel
                </div>
                <div className="text-[11.5px] font-mono text-[#6B7280]">
                  {itsmConfig.slackChannel}
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  onUpdateItsmConfig({ slackAlertsEnabled: !itsmConfig.slackAlertsEnabled })
                }
                className={`px-3 py-1 rounded-md text-[12px] font-medium border transition-colors ${
                  itsmConfig.slackAlertsEnabled
                    ? 'bg-[#ECFDF5] text-[#059669] border-[#A7F3D0]'
                    : 'bg-[#F3F4F6] text-[#6B7280] border-[#E5E7EB]'
                }`}
              >
                {itsmConfig.slackAlertsEnabled ? 'Enabled' : 'Muted'}
              </button>
            </div>
          </div>
        </div>

        {/* Live ITSM Ticket Feed */}
        <div className="lg:col-span-7 bg-white border border-[#E5E7EB] rounded-xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-[#F3F4F6] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-[15px] font-semibold text-[#111827]">
                Live ITSM Ticket Queue
              </h3>
              <p className="text-[12px] text-[#6B7280] mt-0.5">
                Synced in real time when SecOps opens Jira or ServiceNow tickets from any finding
              </p>
            </div>

            <button
              type="button"
              onClick={onCreateTestTicket}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5E7EB] bg-white hover:bg-[#F9FAFB] text-[12px] font-medium text-[#111827] whitespace-nowrap"
            >
              <Ticket className="w-3.5 h-3.5 text-[#6D28D9]" />
              <span>Route Next Toxic Finding</span>
            </button>
          </div>

          <div className="divide-y divide-[#F3F4F6] flex-1">
            {tickets.map((tkt) => {
              const linkedStore = datastores.find((d) => d.id === tkt.storeId);
              return (
                <div key={tkt.id} className="px-5 py-3.5 hover:bg-[#FAFAFB] transition-colors">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded font-mono text-[11.5px] font-semibold ${
                          tkt.provider === 'jira'
                            ? 'bg-[#EFF6FF] text-[#2563EB] border border-[#BFDBFE]'
                            : 'bg-[#ECFDF5] text-[#059669] border border-[#A7F3D0]'
                        }`}
                      >
                        {tkt.key}
                      </span>
                      <span className="text-[13.5px] font-semibold text-[#111827]">
                        {tkt.storeName}
                      </span>
                    </div>

                    <span className="text-[11.5px] font-mono text-[#6B7280]">{tkt.createdAt}</span>
                  </div>

                  <p className="text-[12.5px] text-[#4B5563] mt-1">{tkt.summary}</p>

                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[12px]">
                    <div className="flex items-center gap-2 text-[#6B7280]">
                      <span>
                        Owner: <strong className="font-medium text-[#374151]">{tkt.owner}</strong>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="px-2 py-0.5 rounded bg-[#FEE2E2] text-[#B91C1C] text-[11px] font-medium">
                        {tkt.priority}
                      </span>
                    </div>

                    {linkedStore && (
                      <button
                        type="button"
                        onClick={() => onSelectStore(linkedStore)}
                        className="inline-flex items-center gap-1 text-[#6D28D9] hover:text-[#5B21B6] font-medium"
                      >
                        <span>Inspect Store</span>
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Connect New Data Source Modal */}
      {onboardingOpen && activeSource && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Connect new data source"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOnboardingOpen(false);
          }}
        >
          <div className="bg-white border border-[#E5E7EB] rounded-xl shadow-xl w-full max-w-[540px] overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E5E7EB] flex items-center justify-between">
              <div>
                <h3 className="text-[16px] font-semibold text-[#111827]">
                  Onboard Cloud or SaaS Data Estate
                </h3>
                <p className="text-[12px] text-[#6B7280] mt-0.5">
                  Select provider &amp; Day-1 permission scope
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOnboardingOpen(false)}
                aria-label="Close onboarding modal"
                className="p-1.5 rounded-lg text-[#6B7280] hover:bg-[#F3F4F6]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <div>
                <div className="text-[12px] font-medium text-[#374151] mb-2">
                  1. Select Estate Connector
                </div>
                <div className="space-y-2">
                  {availableSources.map((src) => {
                    const selected = src.id === activeSource.id;
                    return (
                      <button
                        key={src.id}
                        type="button"
                        onClick={() => setSelectedSourceId(src.id)}
                        className={`w-full text-left p-3 rounded-xl border transition-colors flex items-center justify-between gap-3 ${
                          selected
                            ? 'border-[#6D28D9] bg-[#F5F3FF]/60'
                            : 'border-[#E5E7EB] hover:bg-[#F9FAFB]'
                        }`}
                      >
                        <div>
                          <div className="text-[13.5px] font-semibold text-[#111827]">
                            {src.name}
                          </div>
                          <div className="text-[12px] text-[#6B7280] mt-0.5">
                            {src.scopeDescription}
                          </div>
                        </div>
                        <span className="text-[12px] font-mono tabular-nums text-[#374151] shrink-0">
                          +{src.storesMapped.toLocaleString()} stores
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="text-[12px] font-medium text-[#374151] mb-2">
                  2. Permission Posture
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setSelectedMode('read-only')}
                    className={`p-3 rounded-xl border text-left transition-colors ${
                      selectedMode === 'read-only'
                        ? 'border-[#6D28D9] bg-[#F5F3FF]/60'
                        : 'border-[#E5E7EB] hover:bg-[#F9FAFB]'
                    }`}
                  >
                    <div className="text-[13px] font-semibold text-[#111827]">
                      Read-Only Discovery
                    </div>
                    <div className="text-[11.5px] text-[#4B5563] mt-1">
                      Fastest security approval (~{activeSource.onboardingMinutes}m). Routes fixes
                      via ITSM tickets.
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSelectedMode('full-remediation')}
                    className={`p-3 rounded-xl border text-left transition-colors ${
                      selectedMode === 'full-remediation'
                        ? 'border-[#6D28D9] bg-[#F5F3FF]/60'
                        : 'border-[#E5E7EB] hover:bg-[#F9FAFB]'
                    }`}
                  >
                    <div className="text-[13px] font-semibold text-[#111827]">
                      Full Remediation
                    </div>
                    <div className="text-[11.5px] text-[#4B5563] mt-1">
                      Includes scoped write permissions for 1-click lock &amp; revocation actions.
                    </div>
                  </button>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-[#FAFAFB] border border-[#E5E7EB] space-y-1.5">
                <div className="text-[11.5px] font-semibold text-[#374151]">
                  Requested Scopes ({selectedMode === 'read-only' ? 'Read-Only' : 'Read + Write'})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {activeSource.readOnlyScopes.map((sc) => (
                    <span
                      key={sc}
                      className="px-2 py-0.5 rounded border border-[#E5E7EB] bg-white text-[11px] font-mono text-[#374151]"
                    >
                      {sc}
                    </span>
                  ))}
                  {selectedMode === 'full-remediation' &&
                    activeSource.writeScopes.map((sc) => (
                      <span
                        key={sc}
                        className="px-2 py-0.5 rounded border border-[#DDD6FE] bg-[#F5F3FF] text-[11px] font-mono text-[#5B21B6]"
                      >
                        + {sc}
                      </span>
                    ))}
                </div>
              </div>
            </div>

            <div className="px-5 py-3.5 bg-[#FAFAFB] border-t border-[#E5E7EB] flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setOnboardingOpen(false)}
                className="px-3.5 py-2 rounded-lg border border-[#E5E7EB] bg-white text-[13px] font-medium text-[#374151] hover:bg-[#F9FAFB]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmOnboarding}
                className="px-4 py-2 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-[13px] font-medium"
              >
                Connect &amp; Map Estate
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
