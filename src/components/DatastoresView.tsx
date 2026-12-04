import React, { useState } from 'react';
import { Search } from 'lucide-react';
import { getStoreScanState } from '../engine/simulation';
import {
  DatastoreItem,
  Day1Metrics,
  PinnedScope,
  PoolAllocation,
  SensitivityLevel,
} from '../types/cyera';
import { EngineTile } from './CyeraIcons';

interface DatastoresViewProps {
  metrics: Day1Metrics;
  pools: PoolAllocation;
  pinnedScopes: PinnedScope[];
  canaryPromoted: boolean;
  datastores: DatastoreItem[];
  onSelectStore: (store: DatastoreItem) => void;
}

export function DatastoresView({
  metrics,
  pools,
  pinnedScopes,
  canaryPromoted,
  datastores,
  onSelectStore,
}: DatastoresViewProps) {
  const [query, setQuery] = useState('');
  const [sensitivityFilter, setSensitivityFilter] = useState<'All' | SensitivityLevel>('All');

  const rows = datastores
    .map((store) => ({
      store,
      scan: getStoreScanState(store, metrics.hour, pools, pinnedScopes, canaryPromoted),
    }))
    .filter(({ store }) => {
      const matchesQuery =
        !query.trim() ||
        store.name.toLowerCase().includes(query.toLowerCase()) ||
        store.businessUnit.toLowerCase().includes(query.toLowerCase()) ||
        store.subtitle.toLowerCase().includes(query.toLowerCase());
      const matchesSens =
        sensitivityFilter === 'All' || store.sensitivity === sensitivityFilter;
      return matchesQuery && matchesSens;
    });

  return (
    <div className="space-y-4">
      {/* Header Card matching Screenshot 4 */}
      <div className="bg-white border border-[#E5E7EB] rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-[17px] font-semibold text-[#111827]">
            Datastores Scan Status
          </h2>
          <p className="text-[12.5px] text-[#6B7280] mt-0.5">
            Hour {metrics.hour} · {metrics.metadataMappedStores.toLocaleString()} metadata-mapped ·{' '}
            {metrics.contentSampledStores.toLocaleString()} content-sampled
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search datastores..."
              aria-label="Search datastores"
              className="pl-9 pr-3 py-1.5 rounded-lg border border-[#E5E7EB] text-[13px] bg-white focus:outline-none focus:border-[#6D28D9] w-56"
            />
          </div>

          <div className="flex items-center bg-[#F3F4F6] p-1 rounded-lg border border-[#E5E7EB]">
            {(['All', 'Restricted', 'Confidential', 'Internal'] as const).map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setSensitivityFilter(level)}
                className={`px-2.5 py-1 rounded-md text-[12px] font-medium whitespace-nowrap transition-colors ${
                  sensitivityFilter === level
                    ? 'bg-white text-[#111827] shadow-xs'
                    : 'text-[#6B7280] hover:text-[#111827]'
                }`}
              >
                {level}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Table Card matching Screenshot 4 */}
      <div className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E5E7EB] text-[12.5px] font-medium text-[#6B7280]">
                <th className="py-3.5 px-5">Datastore</th>
                <th className="py-3.5 px-4">Sensitivity</th>
                <th className="py-3.5 px-4">Verification</th>
                <th className="py-3.5 px-4 w-[32%]">Scanning Status</th>
                <th className="py-3.5 px-5 text-right">Progress</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F3F4F6] text-[13.5px]">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-[#6B7280]">
                    No datastores match the active filter.
                  </td>
                </tr>
              ) : (
                rows.map(({ store, scan }) => {
                  const sensStyle =
                    store.sensitivity === 'Restricted'
                      ? 'bg-[#FCE7F3] text-[#9D174D]'
                      : store.sensitivity === 'Confidential'
                      ? 'bg-[#FED7AA]/60 text-[#9A3412]'
                      : 'bg-[#FEF3C7] text-[#854D0E]';

                  return (
                    <tr
                      key={store.id}
                      onClick={() => onSelectStore(store)}
                      className="hover:bg-[#F9FAFB] cursor-pointer transition-colors"
                    >
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <EngineTile engine={store.engine} />
                          <div>
                            <div className="font-medium text-[#111827]">{store.name}</div>
                            <div className="text-[12px] text-[#9CA3AF]">{store.subtitle}</div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-block text-[12.5px] font-medium px-2.5 py-0.5 rounded-md ${sensStyle}`}
                        >
                          {store.sensitivity}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-block text-[11.5px] font-medium px-2 py-0.5 rounded border whitespace-nowrap ${
                            scan.method === 'Full-Depth Verified'
                              ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#059669]'
                              : scan.method === 'Micro-Sampled'
                              ? 'bg-[#EFF6FF] border-[#BFDBFE] text-[#1D4ED8]'
                              : 'bg-[#F9FAFB] border-[#E5E7EB] text-[#4B5563]'
                          }`}
                        >
                          {scan.method}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="w-full h-1.5 rounded-full bg-[#F3F4F6] overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              scan.isDone ? 'bg-[#059669]' : 'bg-[#2563EB]'
                            }`}
                            style={{ width: `${scan.progressPct}%` }}
                          />
                        </div>
                      </td>

                      <td className="py-3.5 px-5 text-right">
                        {scan.isDone ? (
                          <span className="inline-block font-medium text-[12.5px] text-[#059669] bg-[#ECFDF5] border border-[#A7F3D0] rounded-md px-3 py-0.5 tabular-nums">
                            Done
                          </span>
                        ) : (
                          <span className="inline-block font-mono font-medium text-[12.5px] text-[#374151] bg-white border border-[#E5E7EB] rounded-md px-2.5 py-0.5 tabular-nums min-w-[54px] text-center">
                            {scan.progressPct}%
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
