import React from 'react';
import { X } from 'lucide-react';
import { PRESENTER_NOTES } from '../data/seedData';
import { AuditEvent } from '../types/cyera';

interface PresenterOverlayProps {
  open: boolean;
  currentHour: number;
  events: AuditEvent[];
  onClose: () => void;
  onJumpScene: (step: number) => void;
}

export function PresenterOverlay({
  open,
  currentHour,
  events,
  onClose,
  onJumpScene,
}: PresenterOverlayProps) {
  if (!open) return null;

  const activeNote =
    PRESENTER_NOTES.find((n) => currentHour <= n.hour) ||
    PRESENTER_NOTES[PRESENTER_NOTES.length - 1];

  return (
    <aside
      aria-label="Interview presenter notes"
      className="fixed bottom-4 right-4 z-50 w-[440px] max-w-[calc(100vw-2rem)] max-h-[78vh] overflow-y-auto bg-[#16072B] text-[#E5E7EB] rounded-2xl border border-[#4C1D95] shadow-2xl p-4 text-[12.5px]"
    >
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-white/10">
        <div className="flex items-center gap-2 min-w-0">
          <span className="px-2 py-0.5 rounded bg-[#4C1D95] text-[#DDD6FE] font-mono text-[11px] font-semibold">
            Scene {activeNote.step}/5
          </span>
          <span className="font-semibold text-white truncate">{activeNote.deckRef}</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close presenter notes"
          className="p-1 rounded hover:bg-white/10 text-[#C4B5FD]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="mt-3 space-y-2.5">
        <div className="text-[14px] font-semibold text-white">{activeNote.title}</div>

        <div>
          <div className="text-[11px] text-[#A78BFA] font-semibold">
            Core Thesis
          </div>
          <p className="text-[#DDD6FE] mt-0.5">{activeNote.hypothesis}</p>
        </div>

        <div>
          <div className="text-[11px] text-[#A78BFA] font-semibold">
            Interview Narrative
          </div>
          <p className="text-white/90 mt-0.5 leading-relaxed">{activeNote.say}</p>
        </div>

        <div>
          <div className="text-[11px] text-[#A78BFA] font-semibold">
            Verify On Screen
          </div>
          <ul className="mt-1 space-y-1 text-[#C4B5FD] list-disc pl-4">
            {activeNote.lookFor.map((item, i) => (
              <li key={i}>{item}</li>
            ))}
          </ul>
        </div>

        <div className="pt-2 border-t border-white/10">
          <div className="text-[11px] text-[#A78BFA] font-semibold mb-1.5">
            Jump to Deck Milestone (Keys 1–5)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {PRESENTER_NOTES.map((note) => (
              <button
                key={note.step}
                type="button"
                onClick={() => onJumpScene(note.step)}
                className={`px-2.5 py-1 rounded-md text-[11.5px] font-medium transition-colors ${
                  note.step === activeNote.step
                    ? 'bg-[#7C3AED] text-white'
                    : 'bg-[#240E42] text-[#DDD6FE] hover:bg-[#3B1768]'
                }`}
              >
                {note.step} · Hr {note.hour}
              </button>
            ))}
          </div>
        </div>

        <div className="pt-2 border-t border-white/10">
          <div className="text-[11px] text-[#A78BFA] font-semibold mb-1">
            Recent Interaction Log
          </div>
          <div className="space-y-1 font-mono text-[11px] text-[#86EFAC]">
            {events.length === 0 ? (
              <div className="text-white/40">Interact with controls to log state changes</div>
            ) : (
              events.slice(0, 4).map((ev) => (
                <div key={ev.id} className="truncate">
                  <span className="text-white/40">{ev.timestamp}</span> {ev.event}{' '}
                  <span className="text-[#C4B5FD]">{ev.detail}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
