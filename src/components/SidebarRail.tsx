import React from 'react';
import {
  Activity,
  Database,
  FileText,
  Layers,
  ListChecks,
  Plug,
  Presentation,
  RotateCcw,
  User,
} from 'lucide-react';
import { NavView } from '../types/cyera';
import { CyeraMark } from './CyeraIcons';

interface SidebarRailProps {
  activeNav: NavView;
  onSelectNav: (nav: NavView) => void;
  presenterOpen: boolean;
  onTogglePresenter: () => void;
  onReset: () => void;
  onUserNotice: () => void;
}

const NAV_ITEMS: { id: NavView; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'command', label: 'Risk Command', icon: Activity },
  { id: 'queue', label: 'Adaptive Queue', icon: ListChecks },
  { id: 'datastores', label: 'Datastores', icon: Database },
  { id: 'dataclasses', label: 'Data Classes', icon: Layers },
  { id: 'brief', label: 'Day-1 Brief', icon: FileText },
  { id: 'connectors', label: 'Connectors', icon: Plug },
];

export function SidebarRail({
  activeNav,
  onSelectNav,
  presenterOpen,
  onTogglePresenter,
  onReset,
  onUserNotice,
}: SidebarRailProps) {
  return (
    <aside
      aria-label="Primary navigation"
      className="w-[228px] h-full shrink-0 bg-white border-r border-[#E5E7EB] flex flex-col justify-between py-4 px-3 select-none overflow-y-auto"
    >
      <div>
        <div className="px-2.5 pb-5 mb-3 border-b border-[#F3F4F6] flex items-center gap-2.5">
          <CyeraMark className="w-6 h-6 shrink-0" />
          <div className="min-w-0">
            <div className="text-[17px] font-semibold tracking-tight text-[#16072B] leading-none">
              cyera
            </div>
            <div className="text-[11px] text-[#6B7280] mt-1 truncate">
              Day-1 Risk Clarity
            </div>
          </div>
        </div>

        <nav className="space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectNav(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#F5F3FF] text-[#5B21B6]'
                    : 'text-[#4B5563] hover:bg-[#F9FAFB] hover:text-[#111827]'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active ? 'text-[#7C3AED]' : 'text-[#6B7280]'
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="pt-3 border-t border-[#F3F4F6] space-y-1">
        <button
          type="button"
          onClick={onTogglePresenter}
          className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-[12.5px] font-medium transition-colors whitespace-nowrap ${
            presenterOpen
              ? 'bg-[#16072B] text-white'
              : 'text-[#4B5563] hover:bg-[#F9FAFB] hover:text-[#111827]'
          }`}
        >
          <span className="flex items-center gap-2">
            <Presentation className="w-4 h-4 shrink-0" />
            <span>Presenter Notes</span>
          </span>
          <kbd
            className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
              presenterOpen
                ? 'bg-white/15 text-white'
                : 'bg-[#F3F4F6] text-[#6B7280]'
            }`}
          >
            P
          </kbd>
        </button>

        <button
          type="button"
          onClick={onReset}
          className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-[12.5px] font-medium text-[#6B7280] hover:bg-[#F9FAFB] hover:text-[#111827] transition-colors whitespace-nowrap"
        >
          <span className="flex items-center gap-2">
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            <span>Reset Simulation</span>
          </span>
          <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#F3F4F6] text-[#6B7280]">
            R
          </kbd>
        </button>

        <div className="pt-2 mt-2 border-t border-[#F3F4F6]">
          <button
            type="button"
            onClick={onUserNotice}
            onMouseEnter={onUserNotice}
            aria-label="User account"
            className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[12.5px] font-medium text-[#4B5563] hover:bg-[#F9FAFB] hover:text-[#111827] transition-colors whitespace-nowrap"
          >
            <span className="w-6 h-6 rounded-full bg-[#F3F4F6] border border-[#E5E7EB] flex items-center justify-center shrink-0">
              <User className="w-3.5 h-3.5 text-[#6B7280]" />
            </span>
            <span className="truncate">User Account</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
