import React, { useState } from 'react';
import { Search } from 'lucide-react';
import { DataClassItem, Day1Metrics } from '../types/cyera';

interface DataClassesViewProps {
  metrics: Day1Metrics;
  dataClasses: DataClassItem[];
}

function SeverityCounter({
  label,
  count,
  tone,
}: {
  label: 'C' | 'H' | 'M' | 'L';
  count: number;
  tone: 'red' | 'orange' | 'amber' | 'blue';
}) {
  const isZero = count === 0;
  const styles = isZero
    ? {
        wrap: 'border-[#E5E7EB] text-[#9CA3AF]',
        divider: 'border-[#E5E7EB]',
      }
    : {
        red: { wrap: 'border-[#FCA5A5] text-[#DC2626] bg-[#FEF2F2]/40', divider: 'border-[#FCA5A5]' },
        orange: { wrap: 'border-[#FDBA74] text-[#EA580C] bg-[#FFF7ED]/40', divider: 'border-[#FDBA74]' },
        amber: { wrap: 'border-[#FCD34D] text-[#D97706] bg-[#FFFBEB]/40', divider: 'border-[#FCD34D]' },
        blue: { wrap: 'border-[#93C5FD] text-[#2563EB] bg-[#EFF6FF]/40', divider: 'border-[#93C5FD]' },
      }[tone];

  return (
    <span
      className={`inline-flex items-center rounded-md border text-[12px] font-mono tabular-nums overflow-hidden ${styles.wrap}`}
    >
      <span className={`px-1.5 py-0.5 font-semibold border-r ${styles.divider}`}>{label}</span>
      <span className="px-2 py-0.5 font-medium min-w-[28px] text-center">{count}</span>
    </span>
  );
}

export function DataClassesView({ metrics, dataClasses }: DataClassesViewProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | DataClassItem['category']>('All');

  const discoveredClasses = dataClasses.filter((dc) => metrics.hour >= dc.discoveredAtHour);
  const totalFoundHeadline =
    metrics.hour <= 2
      ? 0
      : Math.min(240, Math.round((discoveredClasses.length / dataClasses.length) * 240));

  const filtered = discoveredClasses.filter((dc) => {
    const matchesQuery =
      !query.trim() ||
      dc.name.toLowerCase().includes(query.toLowerCase()) ||
      dc.contextTags.some((t) => t.toLowerCase().includes(query.toLowerCase()));
    const matchesCat = category === 'All' || dc.category === category;
    return matchesQuery && matchesCat;
  });

  return (
    <div className="space-y-4">
      {/* Header Card matching Screenshot 3 */}
      <div className="bg-white border border-[#E5E7EB] rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-[17px] font-semibold text-[#111827] tabular-nums">
            {totalFoundHeadline} Data Classes Found
          </h2>
          <p className="text-[12.5px] text-[#6B7280] mt-0.5">
            {metrics.hour <= 2
              ? 'Content classification begins at Hour 2 after metadata sweep completes'
              : `Micro-sampled across high-exposure and canary cohorts as of Hour ${metrics.hour}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter data classes..."
              aria-label="Filter data classes"
              className="pl-9 pr-3 py-1.5 rounded-lg border border-[#E5E7EB] text-[13px] bg-white focus:outline-none focus:border-[#6D28D9] w-52"
            />
          </div>

          <div className="flex items-center bg-[#F3F4F6] p-1 rounded-lg border border-[#E5E7EB]">
            {(['All', 'PII', 'Credentials', 'Financial', 'Healthcare', 'IP'] as const).map(
              (cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`px-2.5 py-1 rounded-md text-[12px] font-medium whitespace-nowrap transition-colors ${
                    category === cat
                      ? 'bg-white text-[#111827] shadow-xs'
                      : 'text-[#6B7280] hover:text-[#111827]'
                  }`}
                >
                  {cat}
                </button>
              )
            )}
          </div>
        </div>
      </div>

      {/* Table Card matching Screenshot 3 */}
      <div className="bg-white border border-[#E5E7EB] rounded-xl overflow-hidden">
        {metrics.hour <= 2 ? (
          <div className="px-6 py-12 text-center">
            <div className="text-[14px] font-semibold text-[#111827]">
              No payload data classes classified yet (Hour {metrics.hour})
            </div>
            <p className="text-[13px] text-[#6B7280] mt-1 max-w-md mx-auto">
              Phase 1 (Hours 0–2) performs zero-copy metadata mapping only. Advance the Day-1
              timeline to Hour 4+ to inspect micro-sampled PII, credentials, and IP classes.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5E7EB] text-[12.5px] font-medium text-[#6B7280]">
                  <th className="py-3.5 px-5">Data</th>
                  <th className="py-3.5 px-4">Context</th>
                  <th className="py-3.5 px-4">Total Records</th>
                  <th className="py-3.5 px-5">Issues</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3F4F6] text-[13.5px]">
                {filtered.map((dc) => (
                  <tr key={dc.id} className="hover:bg-[#F9FAFB] transition-colors">
                    <td className="py-3.5 px-5">
                      <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md border border-[#E5E7EB] bg-white text-[13px] font-medium text-[#111827]">
                        <span
                          className="w-2 h-2 rounded-[2px] shrink-0"
                          style={{ backgroundColor: dc.dotColor }}
                          aria-hidden="true"
                        />
                        <span>{dc.name}</span>
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {dc.contextTags.map((tag) => (
                          <span
                            key={tag}
                            className="inline-block px-2.5 py-0.5 rounded-md border border-[#E5E7EB] bg-white text-[12.5px] text-[#374151]"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </td>

                    <td className="py-3.5 px-4 font-mono tabular-nums font-medium text-[#111827]">
                      {dc.totalRecords}
                    </td>

                    <td className="py-3.5 px-5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <SeverityCounter label="C" count={dc.issues.critical} tone="red" />
                        <SeverityCounter label="H" count={dc.issues.high} tone="orange" />
                        <SeverityCounter label="M" count={dc.issues.medium} tone="amber" />
                        <SeverityCounter label="L" count={dc.issues.low} tone="blue" />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
