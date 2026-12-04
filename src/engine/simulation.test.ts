import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DATASTORES,
  DEFAULT_POOLS,
  INITIAL_CONNECTORS,
  INITIAL_PINNED_SCOPES,
} from '../data/seedData';
import {
  canAddPinnedScope,
  canRemediateStoreInPlace,
  computeDay1Metrics,
  getStoreScanState,
  MAX_PINNED_SCOPES,
  normalizePools,
} from './simulation';

test('normalizePools preserves 100% total allocation across all sliders', () => {
  const next = normalizePools('exploration', 25, DEFAULT_POOLS);
  assert.equal(next.exploitation + next.exploration + next.override, 100);
  assert.equal(next.exploration, 25);

  const greedy = normalizePools('exploitation', 100, DEFAULT_POOLS);
  assert.deepEqual(greedy, { exploitation: 100, exploration: 0, override: 0 });
});

test('Hour 0 -> 2 -> 12 -> 24 progression maps 352,400 stores first, then verifies toxic exposures', () => {
  const h0 = computeDay1Metrics(0, DEFAULT_POOLS, INITIAL_PINNED_SCOPES, false, DATASTORES, [], []);
  assert.equal(h0.metadataMappedStores, 0);
  assert.equal(h0.verifiedToxicCount, 0);

  const h2 = computeDay1Metrics(2, DEFAULT_POOLS, INITIAL_PINNED_SCOPES, false, DATASTORES, [], []);
  assert.equal(h2.metadataMappedStores, 352400);
  assert.equal(h2.verifiedToxicCount, 0);

  const h12 = computeDay1Metrics(12, DEFAULT_POOLS, INITIAL_PINNED_SCOPES, false, DATASTORES, [], []);
  assert.equal(h12.verifiedToxicCount, 27);
  assert.ok(h12.residualBoundPct <= 5.5);

  const h24 = computeDay1Metrics(24, DEFAULT_POOLS, INITIAL_PINNED_SCOPES, true, DATASTORES, ['ds-s3-billing'], []);
  assert.ok(h24.day1RecallPct >= 80, `Expected Day-1 recall >= 80%, got ${h24.day1RecallPct}%`);
  assert.ok(h24.verifiedToxicCount > h12.verifiedToxicCount);
  assert.ok(h24.actionRatePct >= 65, `Expected Hr 24 action rate >= 65%, got ${h24.actionRatePct}%`);
  assert.ok(h24.actionRatePct >= h12.actionRatePct, `Expected Hr 24 action rate (${h24.actionRatePct}%) >= Hr 12 (${h12.actionRatePct}%)`);
});

test('100% Greedy Risk-First widens residual bound and triggers blind-spot warning', () => {
  const greedyPools = { exploitation: 100, exploration: 0, override: 0 };
  const greedyMetrics = computeDay1Metrics(12, greedyPools, INITIAL_PINNED_SCOPES, false, DATASTORES, [], []);
  const hybridMetrics = computeDay1Metrics(12, DEFAULT_POOLS, INITIAL_PINNED_SCOPES, false, DATASTORES, [], []);

  assert.ok(greedyMetrics.residualBoundPct > hybridMetrics.residualBoundPct + 8);
  assert.ok(greedyMetrics.blindSpotWarning !== null);
  assert.equal(hybridMetrics.blindSpotWarning, null);
});

test('Canary promotion accelerates shadow-prod sibling stores into active micro-sampling', () => {
  const sibling = DATASTORES.find((d) => d.id === 'ds-s3-shadow-sibling')!;
  const before = getStoreScanState(sibling, 8, DEFAULT_POOLS, INITIAL_PINNED_SCOPES, false);
  const after = getStoreScanState(sibling, 8, DEFAULT_POOLS, INITIAL_PINNED_SCOPES, true);

  assert.equal(before.method, 'Metadata-Only');
  assert.equal(after.method, 'Micro-Sampled');
  assert.equal(after.effectivePool, 'exploitation');
});

test('Pinned scope quota enforces max 3 active scopes per workspace', () => {
  const twoPins = INITIAL_PINNED_SCOPES;
  assert.equal(canAddPinnedScope(twoPins).allowed, true);

  const threePins = [
    ...twoPins,
    {
      id: 'pin-3',
      name: 'Extra Scope',
      targetFilter: 's3://extra-*',
      reason: 'Audit',
      pinnedBy: 'SecOps',
      storesAffected: 100,
      etaHours: '1h',
    },
  ];
  assert.equal(threePins.length, MAX_PINNED_SCOPES);
  assert.equal(canAddPinnedScope(threePins).allowed, false);
});

test('Connector permission mode controls whether in-place write remediation is permitted', () => {
  assert.equal(canRemediateStoreInPlace('s3', INITIAL_CONNECTORS), true);
  assert.equal(canRemediateStoreInPlace('sharepoint', INITIAL_CONNECTORS), false);

  const downgradedAws = INITIAL_CONNECTORS.map((c) =>
    c.id === 'conn-aws' ? { ...c, permissionMode: 'read-only' as const } : c
  );
  assert.equal(canRemediateStoreInPlace('s3', downgradedAws), false);
});

test('24h Delivery SLI reflects pass, at-risk, and fail states accurately', () => {
  const h0 = computeDay1Metrics(0, DEFAULT_POOLS, INITIAL_PINNED_SCOPES, false, DATASTORES, [], []);
  assert.equal(h0.deliverySliStatus, 'pending');

  const h12Pass = computeDay1Metrics(12, DEFAULT_POOLS, INITIAL_PINNED_SCOPES, false, DATASTORES, [], []);
  assert.equal(h12Pass.deliverySliStatus, 'pass');

  const h24Pass = computeDay1Metrics(24, DEFAULT_POOLS, INITIAL_PINNED_SCOPES, true, DATASTORES, [], []);
  assert.equal(h24Pass.deliverySliStatus, 'pass');

  const greedy = { exploitation: 100, exploration: 0, override: 0 };
  const h12Risk = computeDay1Metrics(12, greedy, INITIAL_PINNED_SCOPES, false, DATASTORES, [], []);
  assert.equal(h12Risk.deliverySliStatus, 'at-risk');

  const h24Fail = computeDay1Metrics(24, greedy, INITIAL_PINNED_SCOPES, false, DATASTORES, [], []);
  assert.equal(h24Fail.deliverySliStatus, 'fail');
});
