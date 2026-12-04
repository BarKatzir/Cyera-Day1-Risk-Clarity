import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AdaptiveQueueView } from './components/AdaptiveQueueView';
import { CisoCommandCenter } from './components/CisoCommandCenter';
import { ConnectorsView } from './components/ConnectorsView';
import { DataClassesView } from './components/DataClassesView';
import { DatastoreDrawer } from './components/DatastoreDrawer';
import { DatastoresView } from './components/DatastoresView';
import { Day1BriefView } from './components/Day1BriefView';
import { PinScopeModal } from './components/PinScopeModal';
import { PresenterOverlay } from './components/PresenterOverlay';
import { SidebarRail } from './components/SidebarRail';
import { WorkspaceHeader } from './components/WorkspaceHeader';
import {
  DATA_CLASSES,
  DATASTORES,
  DEFAULT_POOLS,
  INITIAL_CONNECTORS,
  INITIAL_GUARDRAILS,
  INITIAL_ITSM_CONFIG,
  INITIAL_ITSM_TICKETS,
  INITIAL_PINNED_SCOPES,
  PRESENTER_NOTES,
} from './data/seedData';
import { computeDay1Metrics, MAX_PINNED_SCOPES } from './engine/simulation';
import {
  AccountGuardrail,
  AuditEvent,
  DatastoreItem,
  EstateConnector,
  ItsmConfig,
  ItsmTicketRecord,
  NavView,
  PermissionMode,
  PersonaMode,
  PinnedScope,
  PoolAllocation,
} from './types/cyera';

export default function App() {
  const [activeNav, setActiveNav] = useState<NavView>('command');
  const [persona, setPersona] = useState<PersonaMode>('ciso');
  const [hour, setHour] = useState<number>(12);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [pools, setPools] = useState<PoolAllocation>(DEFAULT_POOLS);
  const [pinnedScopes, setPinnedScopes] = useState<PinnedScope[]>(INITIAL_PINNED_SCOPES);
  const [canaryPromoted, setCanaryPromoted] = useState<boolean>(false);
  const [guardrails, setGuardrails] = useState<AccountGuardrail[]>(INITIAL_GUARDRAILS);
  const [ticketedIds, setTicketedIds] = useState<string[]>([]);
  const [remediatedIds, setRemediatedIds] = useState<string[]>([]);
  const [connectors, setConnectors] = useState<EstateConnector[]>(INITIAL_CONNECTORS);
  const [itsmConfig, setItsmConfig] = useState<ItsmConfig>(INITIAL_ITSM_CONFIG);
  const [itsmTickets, setItsmTickets] = useState<ItsmTicketRecord[]>(INITIAL_ITSM_TICKETS);
  const [selectedStore, setSelectedStore] = useState<DatastoreItem | null>(null);
  const [pinModalOpen, setPinModalOpen] = useState<boolean>(false);
  const [presenterOpen, setPresenterOpen] = useState<boolean>(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 3200);
    return () => clearTimeout(t);
  }, [toastMsg]);

  const logEvent = useCallback((event: string, detail: string) => {
    const ts = new Date().toTimeString().slice(0, 8);
    setEvents((prev) => [
      { id: `${Date.now()}-${Math.random()}`, timestamp: ts, event, detail },
      ...prev.slice(0, 29),
    ]);
  }, []);

  // Day-1 progression playback
  useEffect(() => {
    if (!isPlaying) return;
    const timer = setInterval(() => {
      setHour((prev) => {
        if (prev >= 24) {
          setIsPlaying(false);
          return 24;
        }
        return prev + 1;
      });
    }, 550);
    return () => clearInterval(timer);
  }, [isPlaying]);

  const handleTogglePlay = () => {
    if (!isPlaying && hour >= 24) {
      setHour(0);
    }
    setIsPlaying((prev) => !prev);
  };

  const handleReset = useCallback(() => {
    setIsPlaying(false);
    setHour(12);
    setPools(DEFAULT_POOLS);
    setPinnedScopes(INITIAL_PINNED_SCOPES);
    setCanaryPromoted(false);
    setGuardrails(INITIAL_GUARDRAILS);
    setTicketedIds([]);
    setRemediatedIds([]);
    setConnectors(INITIAL_CONNECTORS);
    setItsmConfig(INITIAL_ITSM_CONFIG);
    setItsmTickets(INITIAL_ITSM_TICKETS);
    setSelectedStore(null);
    setPinModalOpen(false);
    setActiveNav('command');
    setPersona('ciso');
    logEvent('simulation_reset', 'Hour 12 · 85/10/5 default');
    showToast('Simulation reset to Hour 12 default posture.');
  }, [logEvent, showToast]);

  const handleJumpScene = useCallback(
    (step: number) => {
      const note = PRESENTER_NOTES.find((n) => n.step === step);
      if (!note) return;
      setIsPlaying(false);
      setHour(note.hour);
      if (step === 3) {
        setPools(DEFAULT_POOLS);
        setActiveNav('command');
        setPersona('ciso');
      } else if (step === 4) {
        setCanaryPromoted(true);
        setActiveNav('queue');
        setPersona('practitioner');
      } else if (step === 5) {
        setCanaryPromoted(true);
        setActiveNav('brief');
        setPersona('ciso');
      } else {
        setActiveNav('command');
        setPersona('ciso');
      }
      logEvent('scene_jump', `Scene ${step} (Hour ${note.hour})`);
    },
    [logEvent]
  );

  // Keyboard shortcuts: P (presenter), 1-5 (scenes), R (reset), Escape (close drawers)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === 'p' || e.key === 'P') {
        setPresenterOpen((v) => !v);
      } else if (e.key === 'r' || e.key === 'R') {
        handleReset();
      } else if (/^[1-5]$/.test(e.key)) {
        handleJumpScene(Number(e.key));
      } else if (e.key === 'Escape') {
        setSelectedStore(null);
        setPinModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleJumpScene, handleReset]);

  const metrics = useMemo(
    () =>
      computeDay1Metrics(
        hour,
        pools,
        pinnedScopes,
        canaryPromoted,
        DATASTORES,
        ticketedIds,
        remediatedIds
      ),
    [hour, pools, pinnedScopes, canaryPromoted, ticketedIds, remediatedIds]
  );

  const handleChangePersona = (next: PersonaMode) => {
    setPersona(next);
    setActiveNav(next === 'ciso' ? 'command' : 'queue');
    logEvent('persona_switched', next === 'ciso' ? 'CISO View' : 'Decision Queue');
  };

  const handleChangePools = (next: PoolAllocation) => {
    setPools(next);
    logEvent('pools_tuned', `${next.exploitation}/${next.exploration}/${next.override}`);
  };

  const handleAddPin = (scope: PinnedScope, replaceFirstIfFull = false) => {
    setPinnedScopes((prev) => {
      if (prev.length >= MAX_PINNED_SCOPES && replaceFirstIfFull) {
        const nonCisoIdx = prev.findIndex((p) => !p.isCisoOverride);
        const dropIdx = nonCisoIdx >= 0 ? nonCisoIdx : 0;
        const copy = [...prev];
        copy.splice(dropIdx, 1);
        return [...copy, scope];
      }
      if (prev.length >= MAX_PINNED_SCOPES) return prev;
      return [...prev, scope];
    });
    logEvent('scope_pinned', scope.name);
    showToast(`Pinned "${scope.name}" into the 5% fast lane.`);
  };

  const handleRemovePin = (id: string) => {
    const target = pinnedScopes.find((p) => p.id === id);
    setPinnedScopes((prev) => prev.filter((p) => p.id !== id));
    if (target) {
      logEvent('scope_unpinned', target.name);
      showToast(`Removed pin: ${target.name}`);
    }
  };

  const handleTriggerCanaryPromotion = () => {
    setCanaryPromoted(true);
    if (hour < 9) setHour(11);
    logEvent('spot_check_promoted', 'tf-app-worker cohort -> Highest-Risk First');
    showToast('Spot-Check hit! Promoted 14 sibling Terraform stores into Highest-Risk First.');
  };

  const handleUpdateGuardrail = (id: string, patch: Partial<AccountGuardrail>) => {
    setGuardrails((prev) => prev.map((g) => (g.id === id ? { ...g, ...patch } : g)));
    logEvent('guardrail_updated', `${id}`);
  };

  const pushItsmTicket = useCallback(
    (store: DatastoreItem, forcedProvider?: 'jira' | 'servicenow') => {
      const provider = forcedProvider ?? itsmConfig.provider;
      const num = 413 + itsmTickets.length;
      const key =
        provider === 'jira'
          ? `${itsmConfig.jiraProjectKey}-${num}`
          : `${itsmConfig.servicenowQueue}-${num}`;
      const ticket: ItsmTicketRecord = {
        id: `tkt-${Date.now()}-${Math.random()}`,
        key,
        provider,
        storeId: store.id,
        storeName: store.name,
        owner: store.owner,
        priority: store.exposureScore >= 85 ? 'P1 Critical' : 'P2 High',
        summary: `${store.recordsExposed} ${store.dataClasses.join(', ') || 'sensitive'} records flagged (${store.driver}).`,
        createdAt: `Hour ${hour} · live`,
      };
      setItsmTickets((prev) => [ticket, ...prev]);
      return key;
    },
    [hour, itsmConfig.jiraProjectKey, itsmConfig.provider, itsmConfig.servicenowQueue, itsmTickets.length]
  );

  const handleStoreAction = (
    storeId: string,
    actionName: string,
    kind: 'ticket' | 'remediate'
  ) => {
    const st = DATASTORES.find((d) => d.id === storeId);
    if (kind === 'ticket') {
      setTicketedIds((prev) => (prev.includes(storeId) ? prev : [...prev, storeId]));
      if (st && (actionName.includes('Jira') || actionName.includes('ServiceNow'))) {
        const provider = actionName.includes('ServiceNow') ? 'servicenow' : 'jira';
        const ticketKey = pushItsmTicket(st, provider);
        logEvent('itsm_ticket_created', `${ticketKey} · ${st.name}`);
        showToast(`Created ${ticketKey} for ${st.name}.`);
        return;
      }
    } else {
      setRemediatedIds((prev) => (prev.includes(storeId) ? prev : [...prev, storeId]));
    }
    logEvent('remediation_action', `${actionName} · ${st?.name || storeId}`);
    showToast(`${actionName} executed for ${st?.name || storeId}.`);
  };

  const handleChangeConnectorMode = (connectorId: string, mode: PermissionMode) => {
    setConnectors((prev) =>
      prev.map((c) => (c.id === connectorId ? { ...c, permissionMode: mode } : c))
    );
    const conn = connectors.find((c) => c.id === connectorId);
    logEvent('connector_permission_updated', `${conn?.name || connectorId} -> ${mode}`);
    showToast(
      `${conn?.name || 'Connector'} set to ${
        mode === 'read-only' ? 'Read-Only Discovery' : 'Full Remediation Access'
      }.`
    );
  };

  const handleAddConnector = (connector: EstateConnector) => {
    setConnectors((prev) => [connector, ...prev]);
    logEvent('connector_onboarded', `${connector.name} (${connector.permissionMode})`);
    showToast(`Onboarded ${connector.name} (+${connector.storesMapped.toLocaleString()} stores).`);
  };

  const handleCreateTestTicket = () => {
    const nextStore =
      DATASTORES.find((d) => d.isToxic && !ticketedIds.includes(d.id)) || DATASTORES[0];
    setTicketedIds((prev) => (prev.includes(nextStore.id) ? prev : [...prev, nextStore.id]));
    const key = pushItsmTicket(nextStore);
    logEvent('itsm_ticket_routed', `${key} · ${nextStore.name}`);
    showToast(`Routed ${key} to ${nextStore.owner}.`);
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F7F8FA] text-[#111827]">
      {/* Desktop Left Sidebar */}
      <div className="hidden lg:flex lg:sticky lg:top-0 lg:h-screen shrink-0">
        <SidebarRail
          activeNav={activeNav}
          onSelectNav={(nav) => {
            setActiveNav(nav);
            if (nav === 'command') setPersona('ciso');
            if (nav === 'queue') setPersona('practitioner');
          }}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          presenterOpen={presenterOpen}
          onTogglePresenter={() => setPresenterOpen((v) => !v)}
          onReset={handleReset}
          onUserNotice={() => showToast('Not a part of this prototype')}
        />
      </div>

      {/* Mobile Compact Navigation Bar */}
      <div className="lg:hidden bg-white border-b border-[#E5E7EB] px-4 py-2.5 flex items-center justify-between gap-2 overflow-x-auto">
        <span className="font-semibold text-[#16072B] text-[15px] shrink-0">cyera</span>
        <div className="flex items-center gap-1">
          {(
            [
              ['command', 'Command Center'],
              ['queue', 'Decision Queue'],
              ['datastores', 'Datastores'],
              ['dataclasses', 'Data Classes'],
              ['brief', 'Reports'],
              ['connectors', 'Connectors'],
            ] as [NavView, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setActiveNav(id)}
              className={`px-2.5 py-1 rounded-md text-[12px] font-medium whitespace-nowrap ${
                activeNav === id
                  ? 'bg-[#F5F3FF] text-[#5B21B6]'
                  : 'text-[#6B7280]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        <WorkspaceHeader
          metrics={metrics}
          hour={hour}
          onChangeHour={(h) => {
            setIsPlaying(false);
            setHour(h);
          }}
          isPlaying={isPlaying}
          onTogglePlay={handleTogglePlay}
          persona={persona}
          onChangePersona={handleChangePersona}
          showPersonaSwitch={activeNav === 'command' || activeNav === 'queue'}
          onOpenPinModal={() => setPinModalOpen(true)}
          pinnedCount={pinnedScopes.length}
          maxPins={MAX_PINNED_SCOPES}
        />

        <main className="flex-1 px-6 py-6 max-w-[1380px] w-full mx-auto">
          {activeNav === 'command' && (
            <CisoCommandCenter
              metrics={metrics}
              pools={pools}
              pinnedScopes={pinnedScopes}
              canaryPromoted={canaryPromoted}
              datastores={DATASTORES}
              ticketedIds={ticketedIds}
              remediatedIds={remediatedIds}
              onSelectStore={setSelectedStore}
              onNavigate={setActiveNav}
              onOpenPinModal={() => setPinModalOpen(true)}
            />
          )}

          {activeNav === 'queue' && (
            <AdaptiveQueueView
              metrics={metrics}
              pools={pools}
              onChangePools={handleChangePools}
              pinnedScopes={pinnedScopes}
              onRemovePin={handleRemovePin}
              onOpenPinModal={() => setPinModalOpen(true)}
              canaryPromoted={canaryPromoted}
              onTriggerCanaryPromotion={handleTriggerCanaryPromotion}
              datastores={DATASTORES}
              onSelectStore={setSelectedStore}
              guardrails={guardrails}
              onUpdateGuardrail={handleUpdateGuardrail}
            />
          )}

          {activeNav === 'datastores' && (
            <DatastoresView
              metrics={metrics}
              pools={pools}
              pinnedScopes={pinnedScopes}
              canaryPromoted={canaryPromoted}
              datastores={DATASTORES}
              onSelectStore={setSelectedStore}
            />
          )}

          {activeNav === 'dataclasses' && (
            <DataClassesView metrics={metrics} dataClasses={DATA_CLASSES} />
          )}

          {activeNav === 'brief' && (
            <Day1BriefView
              metrics={metrics}
              pools={pools}
              pinnedScopes={pinnedScopes}
              canaryPromoted={canaryPromoted}
              datastores={DATASTORES}
              ticketedIds={ticketedIds}
              remediatedIds={remediatedIds}
              onNavigate={setActiveNav}
              onOpenPinModal={() => setPinModalOpen(true)}
            />
          )}

          {activeNav === 'connectors' && (
            <ConnectorsView
              connectors={connectors}
              onChangePermissionMode={handleChangeConnectorMode}
              onAddConnector={handleAddConnector}
              itsmConfig={itsmConfig}
              onUpdateItsmConfig={(patch) => {
                setItsmConfig((prev) => ({ ...prev, ...patch }));
                logEvent('itsm_config_updated', Object.keys(patch).join(', '));
              }}
              tickets={itsmTickets}
              onCreateTestTicket={handleCreateTestTicket}
              datastores={DATASTORES}
              onSelectStore={setSelectedStore}
            />
          )}
        </main>
      </div>

      {/* Interactive Drawers, Modals & Presenter Overlay */}
      <DatastoreDrawer
        store={selectedStore}
        metrics={metrics}
        pools={pools}
        pinnedScopes={pinnedScopes}
        canaryPromoted={canaryPromoted}
        ticketedIds={ticketedIds}
        remediatedIds={remediatedIds}
        connectors={connectors}
        itsmConfig={itsmConfig}
        onUpgradeConnector={(id) => handleChangeConnectorMode(id, 'full-remediation')}
        onClose={() => setSelectedStore(null)}
        onAction={handleStoreAction}
      />

      <PinScopeModal
        open={pinModalOpen}
        pinnedScopes={pinnedScopes}
        onClose={() => setPinModalOpen(false)}
        onAddPin={handleAddPin}
      />

      <PresenterOverlay
        open={presenterOpen}
        currentHour={hour}
        events={events}
        onClose={() => setPresenterOpen(false)}
        onJumpScene={handleJumpScene}
      />

      {/* Action Feedback Toast */}
      {toastMsg && (
        <div
          role="status"
          className={`fixed bottom-5 left-6 z-50 px-4 py-2.5 rounded-xl bg-[#16072B] text-white text-[13px] font-medium shadow-lg border border-[#4C1D95] transition-all ${
            sidebarCollapsed ? 'lg:left-[96px]' : 'lg:left-[252px]'
          }`}
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
