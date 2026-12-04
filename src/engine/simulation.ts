import { TOTAL_ESTATE_STORES } from '../data/seedData';
import {
  DatastoreItem,
  Day1Metrics,
  EngineType,
  EstateConnector,
  PinnedScope,
  PoolAllocation,
  VerificationMethod,
  WorkerPool,
} from '../types/cyera';

export const MAX_PINNED_SCOPES = 3;

/**
 * Adjusts one worker pool slider while proportionally rebalancing the other two
 * so that exploitation + exploration + override always equals exactly 100%.
 */
export function normalizePools(
  changed: WorkerPool,
  rawValue: number,
  current: PoolAllocation
): PoolAllocation {
  const clamped = Math.max(0, Math.min(100, Math.round(rawValue)));
  const others = (['exploitation', 'exploration', 'override'] as WorkerPool[]).filter(
    (k) => k !== changed
  );
  const remaining = 100 - clamped;
  const sumOthers = current[others[0]] + current[others[1]];

  let firstOther: number;
  if (sumOthers === 0) {
    firstOther = Math.round(remaining / 2);
  } else {
    firstOther = Math.round((current[others[0]] / sumOthers) * remaining);
  }
  const secondOther = remaining - firstOther;

  return {
    ...current,
    [changed]: clamped,
    [others[0]]: firstOther,
    [others[1]]: secondOther,
  };
}

export interface StoreScanState {
  progressPct: number;
  method: VerificationMethod;
  isPinned: boolean;
  effectivePool: WorkerPool;
  isVisibleAtHour: boolean;
  isDone: boolean;
}

export function getStoreScanState(
  store: DatastoreItem,
  hour: number,
  pools: PoolAllocation,
  pinnedScopes: PinnedScope[],
  canaryPromoted: boolean
): StoreScanState {
  const pinnedIds = new Set(pinnedScopes.map((p) => p.id));
  const isPinned =
    pinnedIds.has(store.scopeKey) ||
    pinnedScopes.some((p) => store.account.includes(p.targetFilter.replace('*', '')));

  const effectivePool: WorkerPool = isPinned
    ? 'override'
    : store.isShadowCanaryTarget && canaryPromoted
    ? 'exploitation'
    : store.pool;

  if (hour === 0) {
    return {
      progressPct: 0,
      method: 'Queued',
      isPinned,
      effectivePool,
      isVisibleAtHour: false,
      isDone: false,
    };
  }

  if (hour <= 2) {
    const sweepPct = Math.min(100, Math.round((hour / 2) * 100));
    return {
      progressPct: sweepPct === 100 ? 15 : Math.round(sweepPct * 0.15),
      method: 'Metadata-Only',
      isPinned,
      effectivePool,
      isVisibleAtHour: true,
      isDone: false,
    };
  }

  // Speed multiplier based on assigned pool capacity
  let poolMultiplier = 1;
  if (effectivePool === 'exploitation') {
    poolMultiplier = pools.exploitation === 0 ? 0.15 : 0.7 + (pools.exploitation / 85) * 0.3;
  } else if (effectivePool === 'exploration') {
    poolMultiplier = pools.exploration === 0 ? 0 : 0.6 + (pools.exploration / 10) * 0.4;
  } else {
    poolMultiplier = pools.override === 0 ? 0.25 : 0.8 + (pools.override / 5) * 0.2;
  }

  const adjustedDiscoveryHour =
    effectivePool === 'exploration' && pools.exploration === 0
      ? 999
      : isPinned && pools.override > 0
      ? Math.max(2.5, store.discoveredHour - 2)
      : canaryPromoted && store.isShadowCanaryTarget
      ? Math.min(store.discoveredHour, 7)
      : Math.max(2.5, Number((store.discoveredHour / poolMultiplier).toFixed(1)));

  if (hour < adjustedDiscoveryHour) {
    // Still in metadata-only / queued state
    const waitProgress = Math.min(
      34,
      Math.round(15 + ((hour - 2) / Math.max(1, adjustedDiscoveryHour - 2)) * 19)
    );
    return {
      progressPct: waitProgress,
      method: 'Metadata-Only',
      isPinned,
      effectivePool,
      isVisibleAtHour: true,
      isDone: false,
    };
  }

  const adjustedFullDepthHour =
    effectivePool === 'exploration' && pools.exploration === 0
      ? 999
      : store.fullDepthHour;

  if (hour >= adjustedFullDepthHour) {
    return {
      progressPct: 100,
      method: 'Full-Depth Verified',
      isPinned,
      effectivePool,
      isVisibleAtHour: true,
      isDone: true,
    };
  }

  const span = Math.max(2, adjustedFullDepthHour - adjustedDiscoveryHour);
  const progress = Math.min(
    96,
    Math.max(38, Math.round(38 + ((hour - adjustedDiscoveryHour) / span) * 58))
  );

  return {
    progressPct: progress,
    method: 'Micro-Sampled',
    isPinned,
    effectivePool,
    isVisibleAtHour: true,
    isDone: false,
  };
}

export function computeDay1Metrics(
  hour: number,
  pools: PoolAllocation,
  pinnedScopes: PinnedScope[],
  canaryPromoted: boolean,
  datastores: DatastoreItem[],
  ticketedIds: string[],
  remediatedIds: string[]
): Day1Metrics {
  const h = Math.max(0, Math.min(24, hour));

  let phaseLabel = 'Deployment Initialized';
  if (h > 0 && h <= 2) phaseLabel = 'Phase 1 · Control-Plane Sweep';
  else if (h > 2 && h <= 6) phaseLabel = 'Phase 2 · Blast-Radius Micro-Sampling';
  else if (h > 6 && h <= 16) phaseLabel = 'Phase 2 · Canary Promotion & Pins';
  else if (h > 16) phaseLabel = 'Hour 24 · Board-Ready Risk Posture';

  const metadataMappedStores =
    h === 0 ? 0 : h <= 2 ? Math.round((h / 2) * TOTAL_ESTATE_STORES) : TOTAL_ESTATE_STORES;

  const contentRate = h <= 2 ? 0 : (h - 2) / 22;
  const contentSampledStores = Math.round(
    contentRate * 46800 * (0.75 + (pools.exploitation + pools.exploration) / 380)
  );

  // Exploitation efficiency (peaks around 80-90%)
  const exploitFactor = Math.min(1.08, Math.max(0.25, pools.exploitation / 85));
  // Exploration narrows residual uncertainty
  const exploreFactor = Math.min(1.25, pools.exploration / 10);
  const pinBonus = Math.min(4, pinnedScopes.length);
  const canaryBonus = canaryPromoted && pools.exploration > 0 ? 5 : 0;

  let verifiedToxicCount = 0;
  if (h > 2) {
    // At h=12 with 85/10/5 & 2 pins, hits 27 Verified Toxic (matching Slide 12)
    const curve = Math.pow((h - 2) / 22, 0.72);
    verifiedToxicCount = Math.max(
      1,
      Math.round(curve * 44 * exploitFactor + pinBonus + canaryBonus)
    );
  }

  const predictedHotspotsCount =
    h === 0
      ? 0
      : h <= 2
      ? Math.round((h / 2) * 142)
      : Math.max(18, Math.round(142 - verifiedToxicCount * 1.45 - (canaryPromoted ? 12 : 0)));

  let residualBoundPct = 24.0;
  if (h === 0) {
    residualBoundPct = 24.0;
  } else if (h <= 2) {
    residualBoundPct = Number((24 - (h / 2) * 5.5).toFixed(1));
  } else if (pools.exploration === 0) {
    // Greedy 100% risk-first leaves massive blind spot uncertainty
    residualBoundPct = Number(Math.max(14.8, 18.5 - ((h - 2) / 22) * 3.1).toFixed(1));
  } else {
    // At h=12 with exploration=10, narrows to ±4.2% (matching Slide 12)
    const progress = (h - 2) / 22;
    const targetMin = Math.max(1.1, 1.8 - (exploreFactor - 1) * 0.7);
    const decay = Math.pow(progress, 0.20);
    const rawBound =
      18.5 -
      decay * (18.5 - targetMin) * Math.min(1.12, 0.88 + exploreFactor * 0.12);
    residualBoundPct = Number(Math.max(1.1, rawBound).toFixed(1));
  }

  const highExposureVerifiedPct =
    h <= 2
      ? 0
      : Math.min(99, Math.round(Math.pow((h - 2) / 22, 0.72) * 94 * Math.min(1.06, exploitFactor)));

  const day1RecallPct =
    h <= 2
      ? 0
      : Math.min(
          94,
          Math.round(
            Math.pow((h - 2) / 22, 0.8) *
              (74 * Math.min(1.05, exploitFactor) + (pools.exploration > 0 ? 10 : 0) + (canaryPromoted ? 4 : 0))
          )
        );

  const canaryLiftPct =
    h <= 4 || pools.exploration === 0
      ? 0
      : Math.min(24, Math.round(((h - 4) / 20) * 18 * Math.min(1.3, exploreFactor) + (canaryPromoted ? 4 : 0)));

  const timeToFirstCriticalHrs =
    pools.exploitation >= 70 ? 2.6 : pools.exploitation >= 40 ? 3.8 : 6.4;

  // Action rate derived from both seeded initial tickets and user clicks
  const toxicStores = datastores.filter((d) => d.isToxic);
  const discoveredToxic = toxicStores.filter(
    (d) =>
      getStoreScanState(d, h, pools, pinnedScopes, canaryPromoted).method !== 'Metadata-Only' &&
      getStoreScanState(d, h, pools, pinnedScopes, canaryPromoted).method !== 'Queued'
  );
  const userActedCount = new Set([...ticketedIds, ...remediatedIds]).size;
  const baselineActions = h >= 12 ? 12 : h >= 6 ? 4 : 0;
  const totalActions = baselineActions + userActedCount;
  const denom = Math.max(1, verifiedToxicCount);
  const actionRatePct = h <= 2 ? 0 : Math.min(100, Math.round((totalActions / denom) * 100));

  let blindSpotWarning: string | null = null;
  if (pools.exploration === 0 && h >= 4) {
    blindSpotWarning =
      'Exploration Pool is 0% (Greedy Risk-First). Residual blind-spot uncertainty widened to ±' +
      residualBoundPct +
      '%, leaving untagged & private shadow-prod buckets unprobed.';
  } else if (pools.override === 0 && pinnedScopes.length > 0 && h >= 4) {
    blindSpotWarning =
      'Human Override Pool is 0%. CISO-pinned M&A and compliance scopes are waiting behind the standard queue.';
  } else if (discoveredToxic.length === 0 && h > 4) {
    blindSpotWarning = 'Increase Exploitation Pool to accelerate micro-sampling verification.';
  }

  return {
    hour: h,
    totalEstateStores: TOTAL_ESTATE_STORES,
    metadataMappedStores,
    contentSampledStores,
    highExposureVerifiedPct,
    verifiedToxicCount,
    predictedHotspotsCount,
    residualBoundPct,
    day1RecallPct,
    actionRatePct,
    canaryLiftPct,
    timeToFirstCriticalHrs,
    blindSpotWarning,
    phaseLabel,
  };
}

export function canAddPinnedScope(currentPins: PinnedScope[], isCisoOverride = false): {
  allowed: boolean;
  reason?: string;
} {
  if (currentPins.length < MAX_PINNED_SCOPES) {
    return { allowed: true };
  }
  if (isCisoOverride) {
    return {
      allowed: false,
      reason: `Workspace quota reached (${MAX_PINNED_SCOPES}/${MAX_PINNED_SCOPES}). Unpin a lower-priority scope or confirm CISO override replacement.`,
    };
  }
  return {
    allowed: false,
    reason: `Max ${MAX_PINNED_SCOPES} active pinned scopes per workspace to protect the 5% fast lane from starvation.`,
  };
}

export function getConnectorForEngine(
  engine: EngineType,
  connectors: EstateConnector[]
): EstateConnector | undefined {
  return connectors.find((c) => c.enginesCovered.includes(engine));
}

export function canRemediateStoreInPlace(
  engine: EngineType,
  connectors: EstateConnector[]
): boolean {
  const connector = getConnectorForEngine(engine, connectors);
  return connector ? connector.permissionMode === 'full-remediation' : false;
}
