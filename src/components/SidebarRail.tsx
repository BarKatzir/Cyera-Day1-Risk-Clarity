import React from 'react';
import {
  Activity,
  Database,
  Layers,
  LayoutDashboard,
  ListChecks,
  PanelLeftClose,
  PanelLeftOpen,
  Plug,
  Presentation,
  RotateCcw,
} from 'lucide-react';
import { NavView } from '../types/cyera';
import { CyeraMark } from './CyeraIcons';
import userAvatarImg from '../assets/images/nerdy_user_avatar_1796400702897.jpg';

interface SidebarRailProps {
  activeNav: NavView;
  onSelectNav: (nav: NavView) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  presenterOpen: boolean;
  onTogglePresenter: () => void;
  onReset: () => void;
  onUserNotice: () => void;
}

interface NavGroup {
  label: string;
  items: { id: NavView; label: string; icon: React.ComponentType<{ className?: string }> }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Executive & Operations',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'command', label: 'Command Center', icon: Activity },
      { id: 'queue', label: 'Decision Queue', icon: ListChecks },
    ],
  },
  {
    label: 'Inventory',
    items: [
      { id: 'datastores', label: 'Datastores', icon: Database },
      { id: 'dataclasses', label: 'Data Classes', icon: Layers },
    ],
  },
  {
    label: 'Setup',
    items: [
      { id: 'connectors', label: 'Connectors', icon: Plug },
    ],
  },
];

export function SidebarRail({
  activeNav,
  onSelectNav,
  collapsed,
  onToggleCollapse,
  presenterOpen,
  onTogglePresenter,
  onReset,
  onUserNotice,
}: SidebarRailProps) {
  return (
    <aside
      aria-label="Primary navigation"
      className={`h-full shrink-0 bg-white border-r border-[#E5E7EB] flex flex-col justify-between py-4 px-3 select-none overflow-y-auto transition-[width] duration-200 ${
        collapsed ? 'w-[72px]' : 'w-[228px]'
      }`}
    >
      <div>
        {/* Brand Row + Collapse Toggle */}
        <div
          className={`pb-4 mb-2 border-b border-[#F3F4F6] flex ${
            collapsed ? 'flex-col items-center gap-2.5' : 'items-center justify-between gap-2 px-1.5'
          }`}
        >
          <div className={`flex items-center gap-2.5 min-w-0 ${collapsed ? 'justify-center' : ''}`}>
            <CyeraMark className="w-6 h-6 shrink-0" />
            {!collapsed && (
              <div className="min-w-0">
                <div className="text-[17px] font-semibold tracking-tight text-[#16072B] leading-none">
                  cyera
                </div>
                <div className="text-[11px] text-[#6B7280] mt-1 truncate">
                  Day-1 Risk Clarity
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-md text-[#6B7280] hover:bg-[#F3F4F6] hover:text-[#111827] transition-colors shrink-0"
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Ordered Workflow Navigation */}
        <nav className="space-y-3">
          {NAV_GROUPS.map((group, groupIdx) => (
            <div key={group.label}>
              {!collapsed ? (
                <div className="px-3 pt-1 pb-1 text-[11px] font-medium text-[#9CA3AF] truncate">
                  {group.label}
                </div>
              ) : (
                groupIdx > 0 && <div className="h-px bg-[#F3F4F6] my-2 mx-1" />
              )}

              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeNav === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectNav(item.id)}
                      aria-label={item.label}
                      title={collapsed ? item.label : undefined}
                      className={`w-full flex items-center rounded-lg text-[13px] font-medium whitespace-nowrap ${
                        collapsed ? 'justify-center px-2 py-2.5' : 'gap-2.5 px-3 py-2.5'
                      } ${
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
                      {!collapsed && <span>{item.label}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
      </div>

      {/* Bottom Controls: Presenter, Reset, User */}
      <div className="pt-3 border-t border-[#F3F4F6] space-y-1">
        <button
          type="button"
          onClick={onTogglePresenter}
          aria-label="Presenter Notes"
          title={collapsed ? 'Presenter Notes (P)' : undefined}
          className={`w-full flex items-center rounded-lg text-[12.5px] font-medium transition-colors whitespace-nowrap ${
            collapsed ? 'justify-center px-2 py-2' : 'justify-between px-3 py-2'
          } ${
            presenterOpen
              ? 'bg-[#16072B] text-white'
              : 'text-[#4B5563] hover:bg-[#F9FAFB] hover:text-[#111827]'
          }`}
        >
          <span className="flex items-center gap-2">
            <Presentation className="w-4 h-4 shrink-0" />
            {!collapsed && <span>Presenter Notes</span>}
          </span>
          {!collapsed && (
            <kbd
              className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${
                presenterOpen
                  ? 'bg-white/15 text-white'
                  : 'bg-[#F3F4F6] text-[#6B7280]'
              }`}
            >
              P
            </kbd>
          )}
        </button>

        <button
          type="button"
          onClick={onReset}
          aria-label="Reset Simulation"
          title={collapsed ? 'Reset Simulation (R)' : undefined}
          className={`w-full flex items-center rounded-lg text-[12.5px] font-medium text-[#6B7280] hover:bg-[#F9FAFB] hover:text-[#111827] transition-colors whitespace-nowrap ${
            collapsed ? 'justify-center px-2 py-2' : 'justify-between px-3 py-2'
          }`}
        >
          <span className="flex items-center gap-2">
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            {!collapsed && <span>Reset Simulation</span>}
          </span>
          {!collapsed && (
            <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#F3F4F6] text-[#6B7280]">
              R
            </kbd>
          )}
        </button>

        <div className="pt-2 mt-2 border-t border-[#F3F4F6]">
          <button
            type="button"
            onClick={onUserNotice}
            onMouseEnter={onUserNotice}
            aria-label="Bar Katzir"
            title={collapsed ? 'Bar Katzir' : undefined}
            className={`w-full flex items-center rounded-lg text-[12.5px] font-medium text-[#111827] hover:bg-[#F9FAFB] transition-colors whitespace-nowrap ${
              collapsed ? 'justify-center px-2 py-1.5' : 'gap-2.5 px-2.5 py-1.5'
            }`}
          >
            <img
              src={userAvatarImg}
              alt="Bar Katzir"
              referrerPolicy="no-referrer"
              className="w-7 h-7 rounded-full object-cover border border-[#E5E7EB] shrink-0"
            />
            {!collapsed && <span className="truncate">Bar Katzir</span>}
          </button>
        </div>
      </div>
    </aside>
  );
}
