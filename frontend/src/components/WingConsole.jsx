import React from 'react';
import {
  CheckCircle2,
  Clock,
  PhoneCall,
  Play,
  Users,
} from 'lucide-react';
import { sortQueueTokens } from '../data/mockLabState';

const WING_STATUS_STYLE = {
  OPEN: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  BUSY: 'bg-amber-50 text-amber-800 border-amber-200',
  CLOSED: 'bg-slate-100 text-slate-600 border-slate-200',
};

export default function WingConsole({
  wings,
  tickets,
  assignedWingId = null,
  onCallNext,
  onStartService,
  onCompleteService,
}) {
  const visibleWings = assignedWingId
    ? wings.filter((w) => w.id === assignedWingId)
    : wings;

  const isSingleWing = Boolean(assignedWingId);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-semibold tracking-tight text-[#172B4D]">
            {isSingleWing && visibleWings[0]
              ? `${visibleWings[0].code} Console`
              : 'Wing Console'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {isSingleWing && visibleWings[0]
              ? `Focused queue execution for ${visibleWings[0].name}`
              : 'Execute token lifecycles across Wing A, Wing B, and Wing C'}
          </p>
        </div>
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#EAE4F8] text-[#172B4D] text-xs font-semibold">
          <span>Lifecycle:</span>
          <span className="font-mono-tabular">
            Call Next → Start Service → Complete Service
          </span>
        </div>
      </div>

      {/* Responsive Wing Grid */}
      <div
        className={
          isSingleWing
            ? 'grid grid-cols-1 max-w-xl gap-6 items-start'
            : 'grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6 items-start'
        }
      >
        {visibleWings.map((wing) => {
          const activeToken = tickets.find(
            (t) =>
              t.wingId === wing.id &&
              (t.status === 'IN_SERVICE' || t.status === 'CALLED')
          );
          const waitingQueue = sortQueueTokens(
            tickets.filter(
              (t) => t.wingId === wing.id && t.status === 'VERIFIED'
            )
          );

          const canCallNext =
            wing.status !== 'CLOSED' &&
            !activeToken &&
            waitingQueue.length > 0;
          const canStartService =
            activeToken && activeToken.status === 'CALLED';
          const canCompleteService =
            activeToken &&
            (activeToken.status === 'IN_SERVICE' ||
              activeToken.status === 'CALLED');

          return (
            <section
              key={wing.id}
              className="bg-white rounded-2xl border border-[#E2E8F0] p-4 md:p-6 space-y-5 flex flex-col min-w-0"
            >
              {/* Wing Header */}
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#E2E8F0]">
                <div className="min-w-0">
                  <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 truncate">
                    {wing.code} · {wing.floor}
                  </div>
                  <h2 className="text-base font-semibold tracking-tight text-[#172B4D] mt-0.5 truncate">
                    {wing.shortName}
                  </h2>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full border text-[11px] font-mono-tabular font-semibold shrink-0 ${
                    WING_STATUS_STYLE[wing.status] || WING_STATUS_STYLE.OPEN
                  }`}
                >
                  {wing.status}
                </span>
              </div>

              {/* Currently Serving Highlight Box */}
              <div className="p-4 rounded-xl bg-[#F7F8FC] border border-[#E2E8F0] space-y-2">
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <span>Currently Serving</span>
                  {activeToken && (
                    <span className="px-2 py-0.5 rounded-md bg-[#EAE4F8] text-[#172B4D] font-mono-tabular">
                      {activeToken.status}
                    </span>
                  )}
                </div>

                {activeToken ? (
                  <div className="flex items-center justify-between gap-3 pt-1">
                    <div className="min-w-0">
                      <div className="text-2xl font-bold font-mono-tabular text-[#172B4D]">
                        {activeToken.token}
                      </div>
                      <div className="text-sm font-semibold text-[#172B4D] truncate">
                        {activeToken.patientName}
                      </div>
                      <div className="text-xs text-slate-500 truncate">
                        {activeToken.service}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="py-3 text-center text-xs text-slate-500">
                    Counter ready — no active token
                  </div>
                )}
              </div>

              {/* Lifecycle Action Buttons */}
              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled={!canCallNext}
                  onClick={() => onCallNext(wing.id)}
                  className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
                    canCallNext
                      ? 'bg-[#172B4D] text-white hover:bg-[#1E3A63] cursor-pointer'
                      : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <PhoneCall className="w-4 h-4 shrink-0" />
                  <span>Call Next</span>
                </button>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={!canStartService}
                    onClick={() => onStartService(activeToken.token)}
                    className={`min-w-0 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                      canStartService
                        ? 'bg-[#EAE4F8] text-[#172B4D] hover:bg-[#172B4D] hover:text-white cursor-pointer'
                        : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    <Play className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Start Service</span>
                  </button>

                  <button
                    type="button"
                    disabled={!canCompleteService}
                    onClick={() => onCompleteService(activeToken.token)}
                    className={`min-w-0 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors ${
                      canCompleteService
                        ? 'bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer'
                        : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Complete Service</span>
                  </button>
                </div>
              </div>

              {/* Waiting Queue (ServiceLinkedList order) */}
              <div className="pt-2 border-t border-[#E2E8F0] space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#172B4D] flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-slate-400" />
                    <span>Waiting Queue</span>
                  </span>
                  <span className="font-mono-tabular text-slate-500">
                    {waitingQueue.length} in list
                  </span>
                </div>

                {waitingQueue.length === 0 ? (
                  <div className="p-3.5 rounded-xl bg-[#F7F8FC] border border-[#E2E8F0] text-center text-xs text-slate-500">
                    Queue is empty
                  </div>
                ) : (
                  <ul className="space-y-2">
                    {waitingQueue.map((item, idx) => (
                      <li
                        key={item.token}
                        className="p-3 rounded-xl border border-[#E2E8F0] bg-[#F7F8FC]/60 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-mono-tabular text-slate-400">
                              #{idx + 1}
                            </span>
                            <span className="font-mono-tabular text-xs font-bold text-[#172B4D]">
                              {item.token}
                            </span>
                            <span className="text-[10px] font-mono-tabular px-1.5 py-0.5 rounded bg-[#EAE4F8] text-[#172B4D] font-semibold">
                              {item.priority}
                            </span>
                          </div>
                          <div className="text-xs font-medium text-[#172B4D] truncate mt-0.5">
                            {item.patientName} · {item.service}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 text-[11px] font-mono-tabular text-slate-500 shrink-0">
                          <Clock className="w-3 h-3" />
                          <span>{item.arrivalTime}</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
