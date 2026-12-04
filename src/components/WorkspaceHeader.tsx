import React from 'react';
import { Clock, Pause, Play, Pin } from 'lucide-react';
import { Day1Metrics, PersonaMode } from '../types/cyera';

interface WorkspaceHeaderProps {
  metrics: Day1Metrics;
  hour: number;
  onChangeHour: (hour: number) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  persona: PersonaMode;
  onChangePersona: (persona: PersonaMode) => void;
  showPersonaSwitch: boolean;
  onOpenPinModal: () => void;
  pinnedCount: number;
  maxPins: number;
}

const HOUR_STOPS = [
  { hour: 0, label: 'Hr 0' },
  { hour: 2, label: 'Hr 2' },
  { hour: 6, label: 'Hr 6' },
  { hour: 12, label: 'Hr 12' },
  { hour: 16, label: 'Hr 16' },
  { hour: 24, label: 'Hr 24' },
];

export function WorkspaceHeader({
  metrics,
  hour,
  onChangeHour,
  isPlaying,
  onTogglePlay,
  persona,
  onChangePersona,
  showPersonaSwitch,
  onOpenPinModal,
  pinnedCount,
  maxPins,
}: WorkspaceHeaderProps) {
  return (
    <header className="bg-white border-b border-[#E5E7EB] px-6 py-3 shrink-0">
      {/* Top Bar Contract: Brand/Context — Concise controls — Primary CTA */}
      <div className="flex items-center justify-between gap-6">
        <div className="min-w-0">
          <h1 className="text-[18px] font-semibold text-[#111827] tracking-tight truncate">
            Adaptive Discovery &amp; Day-1 Risk Command
          </h1>
          <p className="text-[12.5px] text-[#6B7280] mt-0.5 truncate">
            {metrics.phaseLabel} · {metrics.metadataMappedStores.toLocaleString()} /{' '}
            {metrics.totalEstateStores.toLocaleString()} stores mapped
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {/* Persona Toggle (shown only on Risk Command & Adaptive Queue) */}
          {showPersonaSwitch && (
            <div
              role="group"
              aria-label="Persona workspace view"
              className="flex items-center bg-[#F3F4F6] p-1 rounded-lg border border-[#E5E7EB]"
            >
              <button
                type="button"
                onClick={() => onChangePersona('ciso')}
                className={`px-3 py-1.5 text-[12px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  persona === 'ciso'
                    ? 'bg-white text-[#111827] shadow-xs'
                    : 'text-[#6B7280] hover:text-[#111827]'
                }`}
              >
                CISO View
              </button>
              <button
                type="button"
                onClick={() => onChangePersona('practitioner')}
                className={`px-3 py-1.5 text-[12px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  persona === 'practitioner'
                    ? 'bg-white text-[#111827] shadow-xs'
                    : 'text-[#6B7280] hover:text-[#111827]'
                }`}
              >
                SecOps Queue
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onOpenPinModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 shadow-xs"
          >
            <Pin className="w-3.5 h-3.5 shrink-0" />
            <span>Pin Scope ({pinnedCount}/{maxPins})</span>
          </button>
        </div>
      </div>

      {/* Interactive Day-1 Timeline Scrubber (Workspace Toolbar row) */}
      <div className="mt-3 pt-3 border-t border-[#F3F4F6] flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause Day-1 timeline' : 'Play Day-1 timeline'}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-[#E5E7EB] bg-white hover:bg-[#F9FAFB] text-[12px] font-medium text-[#374151] whitespace-nowrap"
          >
            {isPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5 text-[#6D28D9]" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 text-[#6D28D9]" />
                <span>Simulate 24h</span>
              </>
            )}
          </button>

          <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#111827] font-mono tabular-nums pl-1">
            <Clock className="w-3.5 h-3.5 text-[#6D28D9]" />
            Hour {hour} / 24
          </span>
        </div>

        <div className="flex-1 min-w-[220px] flex items-center gap-3">
          <input
            type="range"
            min={0}
            max={24}
            step={1}
            value={hour}
            onChange={(e) => onChangeHour(Number(e.target.value))}
            aria-label="Day-1 progression hour"
            className="w-full accent-[#6D28D9] cursor-pointer h-1.5"
          />
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {HOUR_STOPS.map((stop) => {
            const active = hour === stop.hour;
            return (
              <button
                key={stop.hour}
                type="button"
                onClick={() => onChangeHour(stop.hour)}
                className={`px-2.5 py-1 rounded-md text-[12px] font-mono tabular-nums font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#EDE9FE] text-[#5B21B6] border border-[#DDD6FE]'
                    : 'text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827] border border-transparent'
                }`}
              >
                {stop.label}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
}
