import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Search,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  DIAGNOSTIC_SERVICES,
  sortQueueTokens,
} from '../data/mockLabState';
import { useBodyScrollLock } from '../hooks/useBodyScrollLock';

const PRIORITY_BADGE = {
  URGENT: 'bg-rose-50 text-rose-700 border-rose-200',
  APPOINTMENT: 'bg-[#EAE4F8] text-[#172B4D] border-[#D7CCF2]',
  STANDARD: 'bg-slate-100 text-slate-700 border-slate-200',
};

export default function ReceptionDesk({
  tickets,
  wings,
  onVerifyArrival,
  onEscalateUrgency,
  onRegisterWalkIn,
  onExpireTicket,
  onCheckInLate,
}) {
  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupFeedback, setLookupFeedback] = useState(null);

  const [isWalkInOpen, setIsWalkInOpen] = useState(false);
  const [walkInName, setWalkInName] = useState('');
  const [walkInPhone, setWalkInPhone] = useState('');
  const [walkInService, setWalkInService] = useState(
    DIAGNOSTIC_SERVICES[0].name
  );
  const [walkInError, setWalkInError] = useState('');

  useBodyScrollLock(isWalkInOpen);

  const pendingArrivals = tickets.filter((t) => t.status === 'BOOKED');
  const activeQueue = sortQueueTokens(
    tickets.filter((t) => t.status === 'VERIFIED')
  );
  const urgentCount = tickets.filter(
    (t) =>
      t.priority === 'URGENT' &&
      (t.status === 'VERIFIED' ||
        t.status === 'CALLED' ||
        t.status === 'IN_SERVICE')
  ).length;

  const wingNameMap = Object.fromEntries(wings.map((w) => [w.id, w.name]));

  const handleLookupVerify = (e) => {
    e.preventDefault();
    const q = lookupQuery.trim().toLowerCase();
    if (!q) {
      setLookupFeedback({
        type: 'error',
        text: 'Enter an appointment code (APT-xxxx) or token (Q101).',
      });
      return;
    }

    const match = pendingArrivals.find(
      (t) =>
        t.appointmentCode.toLowerCase() === q || t.token.toLowerCase() === q
    );

    if (!match) {
      setLookupFeedback({
        type: 'error',
        text: 'No pending BOOKED arrival matched that code or token.',
      });
      return;
    }

    onVerifyArrival(match.token);
    setLookupQuery('');
    setLookupFeedback({
      type: 'success',
      text: `${match.token} (${match.appointmentCode}) verified and added to the active queue.`,
    });
  };

  const handleWalkInSubmit = (e) => {
    e.preventDefault();
    if (!walkInName.trim()) {
      setWalkInError('Please enter patient full name.');
      return;
    }
    if (!walkInPhone.trim() || walkInPhone.trim().length < 7) {
      setWalkInError('Please enter a valid phone number.');
      return;
    }
    const createdToken = onRegisterWalkIn({
      patientName: walkInName.trim(),
      phone: walkInPhone.trim(),
      service: walkInService,
    });
    setWalkInName('');
    setWalkInPhone('');
    setWalkInService(DIAGNOSTIC_SERVICES[0].name);
    setWalkInError('');
    setIsWalkInOpen(false);
    setLookupFeedback({
      type: 'success',
      text: `Walk-in ${createdToken} registered and immediately VERIFIED in the priority queue.`,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl md:text-2xl font-semibold tracking-tight text-[#172B4D]">
            Reception Desk
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Verify patient arrivals and manage fair priority scheduling
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#EAE4F8] text-[#172B4D] text-xs font-semibold">
            <span>Policy:</span>
            <span className="font-mono-tabular">
              URGENT &gt; APPOINTMENT &gt; STANDARD
            </span>
          </div>

          <button
            type="button"
            onClick={() => setIsWalkInOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#172B4D] text-white text-xs sm:text-sm font-semibold hover:bg-[#1E3A63] transition-colors cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            <span>Register Walk-In Patient</span>
          </button>
        </div>
      </div>

      {/* Top Summary Strip: 3 KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 md:p-6 flex items-center justify-between gap-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Pending Arrivals
            </div>
            <div className="mt-2 text-3xl font-bold font-mono-tabular text-[#172B4D]">
              {pendingArrivals.length}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              Awaiting check-in (BOOKED)
            </div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#EAE4F8] text-[#172B4D] flex items-center justify-center shrink-0">
            <ClipboardCheck className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 md:p-6 flex items-center justify-between gap-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Verified Active Queue
            </div>
            <div className="mt-2 text-3xl font-bold font-mono-tabular text-[#172B4D]">
              {activeQueue.length}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              Waiting for wing call
            </div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-[#EAE4F8] text-[#172B4D] flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 md:p-6 flex items-center justify-between gap-4">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Urgent Escalations
            </div>
            <div className="mt-2 text-3xl font-bold font-mono-tabular text-[#172B4D]">
              {urgentCount}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              Medical / senior priority
            </div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Arrival Verification Panel */}
      <section className="bg-white rounded-2xl border border-[#E2E8F0] p-4 md:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-[#172B4D]">
              Arrival Verification Panel
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Promote BOOKED appointments (APT-xxxx → VERIFIED) into the active
              waiting queue
            </p>
          </div>

          <form
            onSubmit={handleLookupVerify}
            className="flex items-center gap-2.5 w-full sm:w-auto"
          >
            <div className="relative flex-1 sm:w-64 min-w-0">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={lookupQuery}
                onChange={(e) => {
                  setLookupQuery(e.target.value);
                  setLookupFeedback(null);
                }}
                placeholder="APT-1001 or Q101"
                aria-label="Verify by appointment code or token"
                className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-[#E2E8F0] text-sm font-mono-tabular text-[#172B4D] placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#172B4D]/15 focus:border-[#172B4D]"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#172B4D] text-white text-sm font-semibold hover:bg-[#1E3A63] transition-colors cursor-pointer shrink-0"
            >
              Verify Code
            </button>
          </form>
        </div>

        {lookupFeedback && (
          <div
            className={`px-3.5 py-2.5 rounded-xl text-xs font-medium border ${
              lookupFeedback.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-700'
            }`}
          >
            {lookupFeedback.text}
          </div>
        )}

        {pendingArrivals.length === 0 ? (
          <div className="p-6 rounded-xl bg-[#F7F8FC] border border-[#E2E8F0] text-center text-sm text-slate-500">
            All booked arrivals have been verified.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pendingArrivals.map((item) => (
              <div
                key={item.token}
                className={`p-4 rounded-xl border flex flex-col gap-3 ${
                  item.isOverdue
                    ? 'border-amber-200 bg-amber-50/40'
                    : 'border-[#E2E8F0] bg-[#F7F8FC]/60'
                }`}
              >
                <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-tabular text-sm font-bold text-[#172B4D]">
                        {item.token}
                      </span>
                      <span className="text-xs font-mono-tabular px-2 py-0.5 rounded-md bg-white border border-[#E2E8F0] text-slate-600">
                        {item.appointmentCode}
                      </span>
                      <span className="text-[11px] font-mono-tabular text-slate-500">
                        {item.timeSlot}
                      </span>
                      {item.isOverdue && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 border border-amber-300 text-amber-900 text-[10px] font-semibold">
                          Overdue / No-Show (&gt;15m)
                        </span>
                      )}
                    </div>
                    <div className="text-sm font-semibold text-[#172B4D] truncate">
                      {item.patientName}
                    </div>
                    <div className="text-xs text-slate-500 truncate">
                      {item.service} · {wingNameMap[item.wingId] || item.wingId}
                    </div>
                  </div>

                  {!item.isOverdue && (
                    <button
                      type="button"
                      onClick={() => onVerifyArrival(item.token)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#EAE4F8] text-[#172B4D] text-xs font-semibold hover:bg-[#172B4D] hover:text-white transition-colors cursor-pointer shrink-0"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Verify Arrival</span>
                    </button>
                  )}
                </div>

                {item.isOverdue && (
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-amber-200/70">
                    <button
                      type="button"
                      onClick={() => onCheckInLate(item.token)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#172B4D] text-white text-xs font-semibold hover:bg-[#1E3A63] transition-colors cursor-pointer"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>Check-In Late (Standard)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onExpireTicket(item.token)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold hover:bg-rose-600 hover:text-white transition-colors cursor-pointer"
                    >
                      <span>Expire Ticket</span>
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Fair Priority Queue Table */}
      <section className="bg-white rounded-2xl border border-[#E2E8F0] p-4 md:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-[#172B4D]">
              Fair Priority Queue
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Live verified queue ordered by priority with FIFO arrival tie-break
            </p>
          </div>
          <span className="text-xs font-mono-tabular px-2.5 py-1 rounded-lg bg-[#F7F8FC] border border-[#E2E8F0] text-slate-600">
            {activeQueue.length} waiting
          </span>
        </div>

        {activeQueue.length === 0 ? (
          <div className="p-8 rounded-xl bg-[#F7F8FC] border border-[#E2E8F0] text-center space-y-1">
            <CheckCircle2 className="w-6 h-6 text-slate-400 mx-auto" />
            <div className="text-sm font-semibold text-[#172B4D]">
              No patients waiting in queue
            </div>
            <p className="text-xs text-slate-500">
              Verify a booked arrival or register a walk-in above to populate
              the active queue.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto -mx-4 px-4 md:mx-0 md:px-0">
            <table className="w-full min-w-[680px] text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E8F0] text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  <th className="py-3 pr-4">Token</th>
                  <th className="py-3 px-4">Patient</th>
                  <th className="py-3 px-4">Service</th>
                  <th className="py-3 px-4">Assigned Wing</th>
                  <th className="py-3 px-4">Priority &amp; FIFO</th>
                  <th className="py-3 pl-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] text-sm">
                {activeQueue.map((item) => {
                  const isUrgent = item.priority === 'URGENT';
                  return (
                    <tr
                      key={item.token}
                      className="hover:bg-[#F7F8FC]/70 transition-colors"
                    >
                      <td className="py-3.5 pr-4 font-mono-tabular font-bold text-[#172B4D] whitespace-nowrap">
                        {item.token}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-[#172B4D]">
                          {item.patientName}
                        </div>
                        <div className="text-xs font-mono-tabular text-slate-500">
                          {item.phone}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-700">
                        {item.service}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 whitespace-nowrap">
                        {wingNameMap[item.wingId] || item.wingId}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span
                            className={`px-2.5 py-0.5 rounded-full border text-[11px] font-mono-tabular font-semibold ${
                              PRIORITY_BADGE[item.priority] ||
                              PRIORITY_BADGE.STANDARD
                            }`}
                          >
                            {item.priority}
                          </span>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F7F8FC] border border-[#E2E8F0] text-[11px] font-mono-tabular text-slate-500">
                            <Clock className="w-3 h-3" />
                            {item.arrivalTime}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 pl-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          disabled={isUrgent}
                          onClick={() => onEscalateUrgency(item.token)}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                            isUrgent
                              ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                              : 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-600 hover:text-white cursor-pointer'
                          }`}
                        >
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>
                            {isUrgent ? 'Escalated' : 'Escalate Urgency'}
                          </span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Register Walk-In Patient Modal */}
      {isWalkInOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#172B4D]/40 backdrop-blur-[2px] p-4 overflow-y-auto overscroll-contain"
          role="dialog"
          aria-modal="true"
          aria-labelledby="walkin-modal-title"
        >
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto overscroll-contain bg-white rounded-2xl border border-[#E2E8F0] shadow-xl p-5 md:p-6 space-y-5 my-auto">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#EAE4F8] text-[#172B4D] flex items-center justify-center shrink-0">
                  <UserPlus className="w-5 h-5" />
                </div>
                <div>
                  <h2
                    id="walkin-modal-title"
                    className="text-lg font-semibold tracking-tight text-[#172B4D]"
                  >
                    Register Walk-In Patient
                  </h2>
                  <p className="text-xs text-slate-500">
                    Creates an immediately VERIFIED token in the active queue
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsWalkInOpen(false)}
                aria-label="Close walk-in modal"
                className="p-1.5 rounded-lg text-slate-400 hover:text-[#172B4D] hover:bg-[#F0EDF8] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleWalkInSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="walkin-name"
                  className="block text-xs font-semibold text-[#172B4D]"
                >
                  Patient Full Name
                </label>
                <input
                  id="walkin-name"
                  type="text"
                  value={walkInName}
                  onChange={(e) => setWalkInName(e.target.value)}
                  placeholder="e.g. Tariq Mahmood"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm text-[#172B4D] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#172B4D]/15 focus:border-[#172B4D]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="walkin-phone"
                  className="block text-xs font-semibold text-[#172B4D]"
                >
                  Phone Number
                </label>
                <input
                  id="walkin-phone"
                  type="tel"
                  value={walkInPhone}
                  onChange={(e) => setWalkInPhone(e.target.value)}
                  placeholder="e.g. 0300-7654321"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] text-sm font-mono-tabular text-[#172B4D] placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#172B4D]/15 focus:border-[#172B4D]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="walkin-service"
                  className="block text-xs font-semibold text-[#172B4D]"
                >
                  Diagnostic Service
                </label>
                <select
                  id="walkin-service"
                  value={walkInService}
                  onChange={(e) => setWalkInService(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-white text-sm text-[#172B4D] focus:outline-none focus:ring-2 focus:ring-[#172B4D]/15 focus:border-[#172B4D]"
                >
                  {DIAGNOSTIC_SERVICES.map((srv) => (
                    <option key={srv.id} value={srv.name}>
                      {srv.name}
                    </option>
                  ))}
                </select>
              </div>

              {walkInError && (
                <p className="text-xs text-rose-600 font-medium">
                  {walkInError}
                </p>
              )}

              <div className="flex items-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsWalkInOpen(false)}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-[#E2E8F0] text-sm font-semibold text-[#172B4D] hover:bg-[#F0EDF8] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2.5 rounded-xl bg-[#172B4D] text-white text-sm font-semibold hover:bg-[#1E3A63] transition-colors cursor-pointer"
                >
                  Add &amp; Verify
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
