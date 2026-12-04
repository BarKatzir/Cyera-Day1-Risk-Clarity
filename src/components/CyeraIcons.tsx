import React from 'react';
import {
  Cloud,
  Database,
  FileSpreadsheet,
  FolderLock,
  HardDrive,
  Server,
  ShieldAlert,
  Snowflake,
} from 'lucide-react';
import { EngineType } from '../types/cyera';

export function CyeraMark({ className = 'w-6 h-6', dark = false }: { className?: string; dark?: boolean }) {
  const fill = dark ? '#FFFFFF' : '#16072B';
  // 8-dot ring inspired by the Cyera brand mark in the presentation deck
  const dots = [
    { cx: 16, cy: 4, r: 2.1, op: 1 },
    { cx: 24.5, cy: 7.5, r: 1.9, op: 0.9 },
    { cx: 28, cy: 16, r: 1.7, op: 0.78 },
    { cx: 24.5, cy: 24.5, r: 1.5, op: 0.65 },
    { cx: 16, cy: 28, r: 1.4, op: 0.55 },
    { cx: 7.5, cy: 24.5, r: 1.5, op: 0.7 },
    { cx: 4, cy: 16, r: 1.8, op: 0.85 },
    { cx: 7.5, cy: 7.5, r: 2.0, op: 0.95 },
  ];
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      {dots.map((d, idx) => (
        <circle key={idx} cx={d.cx} cy={d.cy} r={d.r} fill={fill} opacity={d.op} />
      ))}
    </svg>
  );
}

export function CyeraWordmark({ dark = false }: { dark?: boolean }) {
  return (
    <div className="flex items-center gap-2 select-none">
      <CyeraMark className="w-6 h-6 shrink-0" dark={dark} />
      <span
        className={`text-[18px] font-semibold tracking-tight leading-none ${
          dark ? 'text-white' : 'text-[#16072B]'
        }`}
      >
        cyera
      </span>
    </div>
  );
}

export function EngineTile({ engine }: { engine: EngineType }) {
  switch (engine) {
    case 'box':
      return (
        <div className="w-8 h-8 rounded-lg bg-[#EFF6FF] border border-[#DBEAFE] flex items-center justify-center shrink-0">
          <span className="text-[10px] font-bold tracking-tight text-[#0061D5]">box</span>
        </div>
      );
    case 'azure':
      return (
        <div className="w-8 h-8 rounded-lg bg-[#EFF6FF] border border-[#DBEAFE] flex items-center justify-center shrink-0 text-[#0078D4]">
          <Database className="w-4 h-4" />
        </div>
      );
    case 'onedrive':
      return (
        <div className="w-8 h-8 rounded-lg bg-[#EFF6FF] border border-[#DBEAFE] flex items-center justify-center shrink-0 text-[#0078D4]">
          <Cloud className="w-4 h-4" />
        </div>
      );
    case 'sharepoint':
      return (
        <div className="w-8 h-8 rounded-lg bg-[#EEF2FF] border border-[#E0E7FF] flex items-center justify-center shrink-0 text-[#036C70]">
          <FileSpreadsheet className="w-4 h-4" />
        </div>
      );
    case 's3':
      return (
        <div className="w-8 h-8 rounded-lg bg-[#FEF2F2] border border-[#FEE2E2] flex items-center justify-center shrink-0 text-[#DC2626]">
          <HardDrive className="w-4 h-4" />
        </div>
      );
    case 'snowflake':
      return (
        <div className="w-8 h-8 rounded-lg bg-[#ECFEFF] border border-[#CFFAFE] flex items-center justify-center shrink-0 text-[#0891B2]">
          <Snowflake className="w-4 h-4" />
        </div>
      );
    case 'rds':
      return (
        <div className="w-8 h-8 rounded-lg bg-[#F5F3FF] border border-[#EDE9FE] flex items-center justify-center shrink-0 text-[#6D28D9]">
          <Server className="w-4 h-4" />
        </div>
      );
    case 'smb':
      return (
        <div className="w-8 h-8 rounded-lg bg-[#F3F4F6] border border-[#E5E7EB] flex items-center justify-center shrink-0 text-[#2563EB]">
          <FolderLock className="w-4 h-4" />
        </div>
      );
    default:
      return (
        <div className="w-8 h-8 rounded-lg bg-[#F3F4F6] border border-[#E5E7EB] flex items-center justify-center shrink-0 text-[#4B5563]">
          <ShieldAlert className="w-4 h-4" />
        </div>
      );
  }
}
