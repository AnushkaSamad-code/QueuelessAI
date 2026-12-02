import React from 'react';
import {
  Activity,
  ArrowLeft,
  CheckCircle2,
  Clock,
  Compass,
  MapPin,
  Ticket,
  User,
} from 'lucide-react';

const STATUS_BADGE_STYLES = {
  BOOKED: 'bg-[#EAE4F8] text-[#172B4D] border-[#D7CCF2]',
  VERIFIED: 'bg-[#172B4D] text-white border-[#172B4D]',
  CALLED: 'bg-[#EAE4F8] text-[#172B4D] border-[#172B4D]',
  IN_SERVICE: 'bg-amber-50 text-amber-800 border-amber-200',
  COMPLETED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  EXPIRED: 'bg-rose-50 text-rose-700 border-rose-200',
};

const STATUS_LABELS = {
  BOOKED: 'BOOKED',
  VERIFIED: 'VERIFIED',
  CALLED: 'CALLED',
  IN_SERVICE: 'IN_SERVICE',
  COMPLETED: 'COMPLETED',
  EXPIRED: 'EXPIRED',
};

export default function PatientPortal({ ticket, wings, onExitPortal }) {
  const assignedWing =
    wings.find((w) => w.id === ticket.wingId) || wings[0];
  const isCompleted = ticket.status === 'COMPLETED';
  const badgeStyle =
    STATUS_BADGE_STYLES[ticket.status] || STATUS_BADGE_STYLES.BOOKED;

  return (
    <div className="min-h-screen bg-[#F7F8FC] text-[#172B4D] flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#172B4D] text-[#EAE4F8] flex items-center justify-center shrink-0">
              <Activity className="w-5 h-5" />
            </div>
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-base font-semibold tracking-tight text-[#172B4D] truncate">
                QueueLess AI
              </span>
              <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-full bg-[#EAE4F8] text-[#172B4D] text-[11px] font-semibold shrink-0">
                Patient Portal
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onExitPortal}
            className="inline-flex items-center gap-2 px-3 sm:px-4 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs sm:text-sm font-semibold text-[#172B4D] hover:bg-[#F0EDF8] transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>Book Another Test / Exit Portal</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 md:px-6 py-6 md:py-10 space-y-6">
        {/* Digital Ticket & Appointment Pass */}
        <section className="bg-white rounded-2xl border border-[#E2E8F0] p-4 md:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-[#E2E8F0]">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-[#EAE4F8] text-[#172B4D] flex items-center justify-center shrink-0">
                <Ticket className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Digital Ticket &amp; Appointment Pass
                </div>
                <h1 className="text-xl font-semibold tracking-tight text-[#172B4D] mt-0.5">
                  {ticket.service}
                </h1>
              </div>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-mono-tabular font-semibold ${badgeStyle}`}
            >
              {isCompleted && <CheckCircle2 className="w-3.5 h-3.5" />}
              <span>{STATUS_LABELS[ticket.status] || ticket.status}</span>
            </span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pt-6">
            <div>
              <div className="text-xs text-slate-500">Queue Token</div>
              <div className="mt-1 text-3xl font-bold font-mono-tabular tracking-tight text-[#172B4D]">
                {ticket.token}
              </div>
            </div>

            <div>
              <div className="text-xs text-slate-500">Appointment Code</div>
              <div className="mt-1 text-lg font-semibold font-mono-tabular text-[#172B4D]">
                {ticket.appointmentCode}
              </div>
            </div>

            <div>
              <div className="text-xs text-slate-500">Patient</div>
              <div className="mt-1 flex items-center gap-1.5 text-sm font-semibold text-[#172B4D]">
                <User className="w-4 h-4 text-slate-400 shrink-0" />
                <span className="truncate">{ticket.patientName}</span>
              </div>
              <div className="text-xs font-mono-tabular text-slate-500 mt-0.5">
                {ticket.phone}
              </div>
            </div>

            <div>
              <div className="text-xs text-slate-500">Time Slot</div>
              <div className="mt-1 text-sm font-semibold font-mono-tabular text-[#172B4D]">
                {ticket.timeSlot}
              </div>
              {!isCompleted &&
                ticket.status !== 'EXPIRED' &&
                ticket.queuePosition !== null && (
                  <div className="text-xs text-slate-500 mt-0.5">
                    Queue Position:{' '}
                    <span className="font-mono-tabular font-semibold text-[#172B4D]">
                      #{ticket.queuePosition}
                    </span>
                  </div>
                )}
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-[#E2E8F0] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>
              Same-Day Pass Validity: Valid until today 11:59 PM (15-min grace
              window for scheduled slots)
            </span>
            {ticket.arrivalTime && (
              <span className="font-mono-tabular text-slate-600">
                Issued at {ticket.arrivalTime}
              </span>
            )}
          </div>
        </section>

        {/* Two-column Route + Wait Time Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Recommended Optimal Wing Route* (or Completed Confirmation) */}
          <section className="bg-white rounded-2xl border border-[#E2E8F0] p-4 md:p-6 flex flex-col justify-between space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  {isCompleted ? 'Visit Summary' : 'A* Smart Navigation'}
                </div>
                <h2 className="text-lg font-semibold tracking-tight text-[#172B4D] mt-0.5">
                  {isCompleted
                    ? 'Wing Routing Status'
                    : 'Recommended Optimal Wing Route*'}
                </h2>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#EAE4F8] text-[#172B4D] flex items-center justify-center shrink-0">
                {isCompleted ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                ) : (
                  <Compass className="w-5 h-5" />
                )}
              </div>
            </div>

            {isCompleted ? (
              <>
                <div className="p-5 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1.5">
                  <div className="text-base font-semibold tracking-tight text-emerald-800">
                    Visit Completed — No further wing routing required
                  </div>
                  <p className="text-xs text-emerald-700">
                    All diagnostic steps for {ticket.token} have been completed.
                    You may exit this portal or book another test.
                  </p>
                </div>
                <div className="text-xs text-slate-500">
                  Completed at {assignedWing.name}
                </div>
              </>
            ) : (
              <>
                <div className="p-4 rounded-xl bg-[#F7F8FC] border border-[#E2E8F0] space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#172B4D]">
                      {assignedWing.name}
                    </span>
                    <span className="text-xs font-mono-tabular font-semibold px-2 py-0.5 rounded-md bg-[#EAE4F8] text-[#172B4D]">
                      ~{assignedWing.walkTimeMins} min walk
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#172B4D]">
                    {assignedWing.routeNodes.map((node, idx) => (
                      <React.Fragment key={node}>
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-[#E2E8F0] font-medium">
                          <MapPin className="w-3 h-3 text-slate-400" />
                          {node}
                        </span>
                        {idx < assignedWing.routeNodes.length - 1 && (
                          <span className="text-slate-400 font-semibold">→</span>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </div>

                <div className="text-xs text-slate-500">
                  {assignedWing.floor} · {assignedWing.countersOpen} active
                  service counters
                </div>
              </>
            )}
          </section>

          {/* Estimated Wait Time Card */}
          <section className="bg-white rounded-2xl border border-[#E2E8F0] p-4 md:p-6 flex flex-col justify-between space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Queue Status
                </div>
                <h2 className="text-lg font-semibold tracking-tight text-[#172B4D] mt-0.5">
                  Estimated Wait Time
                </h2>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#EAE4F8] text-[#172B4D] flex items-center justify-center shrink-0">
                {isCompleted ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-700" />
                ) : (
                  <Clock className="w-5 h-5" />
                )}
              </div>
            </div>

            {isCompleted ? (
              <div className="p-5 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1.5">
                <div className="text-2xl font-semibold tracking-tight text-emerald-800">
                  Service Completed
                </div>
                <p className="text-xs text-emerald-700">
                  Your diagnostic visit has been finalized. Results will be
                  shared with your registered phone number.
                </p>
              </div>
            ) : (
              <div className="p-5 rounded-xl bg-[#F7F8FC] border border-[#E2E8F0] flex items-baseline justify-between gap-4">
                <div>
                  <div className="text-3xl font-bold font-mono-tabular tracking-tight text-[#172B4D]">
                    {ticket.status === 'IN_SERVICE'
                      ? 'Now Serving'
                      : ticket.status === 'CALLED'
                      ? 'Called to Counter'
                      : `~${ticket.estimatedWaitMins} min`}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    {ticket.status === 'IN_SERVICE'
                      ? `Proceed directly to ${assignedWing.shortName}`
                      : ticket.status === 'CALLED'
                      ? `Your token is called — please report to ${assignedWing.shortName}`
                      : ticket.status === 'VERIFIED'
                      ? 'Arrival verified at reception · In active queue'
                      : 'Please check in at Reception upon arrival'}
                  </div>
                </div>
                {ticket.queuePosition !== null && ticket.queuePosition > 0 && (
                  <div className="text-right shrink-0">
                    <div className="text-xs text-slate-500">Ahead</div>
                    <div className="text-lg font-semibold font-mono-tabular text-[#172B4D]">
                      {Math.max(0, ticket.queuePosition - 1)}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="text-xs text-slate-500">
              <span>*Route calculated via A* optimal wing solver</span>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
