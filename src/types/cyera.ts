export type PersonaMode = 'ciso' | 'practitioner';

export type NavView =
  | 'dashboard'
  | 'command'
  | 'queue'
  | 'datastores'
  | 'dataclasses'
  | 'connectors';

export type WorkerPool = 'exploitation' | 'exploration' | 'override';

export type SensitivityLevel = 'Restricted' | 'Confidential' | 'Internal' | 'Public';

export type VerificationMethod =
  | 'Full-Depth Verified'
  | 'Micro-Sampled'
  | 'Metadata-Only'
  | 'Queued';

export type PriorityDriver =
  | 'Public ACL + Prod Tag'
  | 'Spot-Check Promotion'
  | 'Customer-Pinned'
  | 'Untagged IAM Heuristic'
  | 'Large-Store Cap'
  | 'Cross-Account External Share';

export type EngineType = 's3' | 'snowflake' | 'azure' | 'onedrive' | 'sharepoint' | 'box' | 'rds' | 'smb';

export interface PoolAllocation {
  exploitation: number; // default 85
  exploration: number;  // default 10
  override: number;     // default 5
}

export interface SeverityCounts {
  critical: number;
  high: number;
  medium: number;
  low: number;
}

export interface DataClassItem {
  id: string;
  name: string;
  dotColor: string;
  contextTags: string[];
  totalRecords: string;
  issues: SeverityCounts;
  category: 'PII' | 'Credentials' | 'Financial' | 'Healthcare' | 'IP';
  discoveredAtHour: number;
}

export interface DatastoreItem {
  id: string;
  name: string;
  subtitle: string;
  account: string;
  businessUnit: string;
  engine: EngineType;
  sensitivity: SensitivityLevel;
  exposureScore: number; // 0-100 control-plane score
  isToxic: boolean;
  isShadowCanaryTarget?: boolean;
  canaryCohortId?: string;
  isMegaStore?: boolean;
  objectCountLabel: string;
  sizeLabel: string;
  pool: WorkerPool;
  driver: PriorityDriver;
  discoveredHour: number; // hour when first micro-sampled/promoted
  fullDepthHour: number;  // hour when full-depth completes (or > 24 for Day-2+)
  confidencePct: number;
  sampleSliceSummary: string;
  aiSummary: string;
  rationalePoints: string[];
  dataClasses: string[];
  owner: string;
  recordsExposed: string;
  scopeKey: string;
}

export interface PinnedScope {
  id: string;
  name: string;
  targetFilter: string;
  reason: string;
  pinnedBy: string;
  storesAffected: number;
  etaHours: string;
  isCisoOverride?: boolean;
}

export interface AccountGuardrail {
  id: string;
  accountName: string;
  provider: 'AWS' | 'Snowflake' | 'Azure' | 'M365';
  maxRequestsPerSec: number;
  defaultRequestsPerSec: number;
  readReplicaOnly: boolean;
  latencyBackoffMs: number;
  paused: boolean;
  storesCount: number;
}

export interface Day1Metrics {
  hour: number;
  totalEstateStores: number;
  metadataMappedStores: number;
  contentSampledStores: number;
  highExposureVerifiedPct: number;
  verifiedToxicCount: number;
  predictedHotspotsCount: number;
  residualBoundPct: number;
  day1RecallPct: number;
  actionRatePct: number;
  actionsTakenCount: number;
  canaryLiftPct: number;
  timeToFirstCriticalHrs: number;
  deliverySliStatus: 'pass' | 'at-risk' | 'fail' | 'pending';
  deliverySliLabel: string;
  deliverySliDetail: string;
  blindSpotWarning: string | null;
  phaseLabel: string;
}

export interface AuditEvent {
  id: string;
  timestamp: string;
  event: string;
  detail: string;
}

export type PermissionMode = 'read-only' | 'full-remediation';

export interface EstateConnector {
  id: string;
  name: string;
  provider: 'AWS' | 'Azure' | 'M365' | 'Box' | 'Snowflake' | 'SMB' | 'GCP';
  engine: EngineType;
  enginesCovered: EngineType[];
  scopeDescription: string;
  storesMapped: number;
  permissionMode: PermissionMode;
  readOnlyScopes: string[];
  writeScopes: string[];
  onboardingMinutes: number;
  status: 'Connected' | 'Mapping';
  approvalNote: string;
}

export type ItsmProvider = 'jira' | 'servicenow';

export interface ItsmConfig {
  provider: ItsmProvider;
  connected: boolean;
  jiraProjectKey: string;
  servicenowQueue: string;
  autoTicketPolicy: 'manual' | 'critical-only' | 'all-toxic';
  ownerRoutingRule: 'tag-then-iam' | 'bu-lead' | 'manual-triage';
  slackAlertsEnabled: boolean;
  slackChannel: string;
}

export interface ItsmTicketRecord {
  id: string;
  key: string;
  provider: ItsmProvider;
  storeId: string;
  storeName: string;
  owner: string;
  priority: 'P1 Critical' | 'P2 High';
  summary: string;
  createdAt: string;
}
