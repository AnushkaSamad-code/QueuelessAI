import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  ArrowRight,
  CalendarClock,
  Check,
  ChevronDown,
  Clock,
  FlaskConical,
  Search,
  Shield,
  Users,
} from 'lucide-react';
import {
  APPOINTMENT_SLOTS,
  DIAGNOSTIC_SERVICES,
} from '../data/mockLabState';

export default function LandingBooking({
  wings,
  backendOnline = true,
  savedActiveTicket = null,
  onReturnToPortal,
  onCreateBooking,
  onResumeTicket,
  onOpenStaffLogin,
}) {
  const [patientName, setPatientName] = useState('');
  const [phone, setPhone] = useState('');
  const [selectedService, setSelectedService] = useState(
    DIAGNOSTIC_SERVICES[0].name
  );
  const [selectedSlot, setSelectedSlot] = useState(APPOINTMENT_SLOTS[0]);
  const [openDropdown, setOpenDropdown] = useState(null); // 'service' | 'slot' | null
  const [formError, setFormError] = useState('');

  const [resumeQuery, setResumeQuery] = useState('');
  const [resumeError, setResumeError] = useState('');

  const formRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (formRef.current && !formRef.current.contains(e.target)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const activeWingsCount = wings.filter((w) => w.status === 'OPEN').length;

  const handleBookingSubmit = (e) => {
    e.preventDefault();
    if (!patientName.trim()) {
      setFormError('Please enter the patient’s full name.');
      return;
    }
    if (!phone.trim() || phone.trim().length < 7) {
      setFormError('Please enter a valid phone number.');
      return;
    }
    setFormError('');
    setOpenDropdown(null);
    onCreateBooking({
      patientName: patientName.trim(),
      phone: phone.trim(),
      service: selectedService,
      timeSlot: selectedSlot,
    });
  };

  const handleResumeSubmit = (e) => {
    e.preventDefault();
    if (!resumeQuery.trim()) {
      setResumeError('Enter a token (e.g. Q101) or phone number.');
      return;
    }
    const found = onResumeTicket(resumeQuery.trim());
    if (!found) {
      setResumeError('No matching token or phone number found.');
    } else {
      setResumeError('');
    }
  };

  const selectedServiceMeta = DIAGNOSTIC_SERVICES.find(
    (s) => s.name === selectedService
  );

  return (
    <div className="min-h-screen bg-[#F7F8FC] text-[#172B4D] flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-4 min-w-0">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#172B4D] text-[#EAE4F8] flex items-center justify-center shrink-0">
                <Activity className="w-5 h-5" />
              </div>
              <span className="text-lg font-semibold tracking-tight text-[#172B4D]">
                QueueLess AI
              </span>
            </div>

            {backendOnline ? (
              <div className="hidden sm:inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EAE4F8] text-[#172B4D] text-xs font-semibold">
                <span className="w-2 h-2 rounded-full bg-emerald-600" />
                <span>Lab Online</span>
                <span className="text-slate-400">·</span>
                <span className="font-mono-tabular">
                  {activeWingsCount} Wings Active
                </span>
              </div>
            ) : (
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                <span>Server Offline (Run :8000)</span>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onOpenStaffLogin}
            className="inline-flex items-center gap-2 px-3 sm:px-4 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs sm:text-sm font-semibold text-[#172B4D] hover:bg-[#F0EDF8] transition-colors cursor-pointer shrink-0"
          >
            <Shield className="w-4 h-4 text-[#172B4D]" />
            <span>Staff Portal</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 md:px-6 py-6 md:py-10">
        {savedActiveTicket && (
          <div className="mb-6 p-4 rounded-2xl bg-[#EAE4F8] border border-[#D7CCF2] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span className="px-2.5 py-1 rounded-lg bg-[#172B4D] text-white text-xs font-mono-tabular font-bold shrink-0">
                {savedActiveTicket.token}
              </span>
              <span className="text-sm font-semibold text-[#172B4D] truncate">
                Active Ticket: {savedActiveTicket.token} ({savedActiveTicket.service})
              </span>
            </div>
            <button
              type="button"
              onClick={onReturnToPortal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#172B4D] text-white text-xs font-semibold hover:bg-[#1E3A63] transition-colors cursor-pointer shrink-0"
            >
              <span>Return to My Patient Portal</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div className="mb-8 max-w-2xl">
          <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-[#172B4D]">
            Diagnostic Lab Check-In &amp; Smart Routing
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Book your diagnostic test in seconds. QueueLess AI assigns your
            digital token and routes you to the fastest available lab wing.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Instant Diagnostic Booking Card */}
          <section className="lg:col-span-7 bg-white rounded-2xl border border-[#E2E8F0] p-4 md:p-6">
            <div className="flex items-center justify-between gap-4 pb-5 border-b border-[#E2E8F0]">
              <div>
                <h2 className="text-lg font-semibold tracking-tight text-[#172B4D]">
                  Instant Diagnostic Booking
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  No account required — your pass opens immediately after submission
                </p>
              </div>
              <div className="w-10 h-10 rounded-xl bg-[#EAE4F8] text-[#172B4D] flex items-center justify-center shrink-0">
                <FlaskConical className="w-5 h-5" />
              </div>
            </div>

            <form
              ref={formRef}
              onSubmit={handleBookingSubmit}
              className="mt-6 space-y-5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-1.5">
                  <label
                    htmlFor="patient-name"
                    className="block text-xs font-semibold text-[#172B4D]"
                  >
                    Patient Full Name
                  </label>
                  <input
                    id="patient-name"
                    type="text"
                    value={patientName}
                    onChange={(e) => setPatientName(e.target.value)}
                    placeholder="e.g. Zainab Ali"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-white text-sm text-[#172B4D] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#172B4D]/15 focus:border-[#172B4D]"
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="patient-phone"
                    className="block text-xs font-semibold text-[#172B4D]"
                  >
                    Phone Number
                  </label>
                  <input
                    id="patient-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. 0300-1234567"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-white text-sm font-mono-tabular text-[#172B4D] placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#172B4D]/15 focus:border-[#172B4D]"
                  />
                </div>
              </div>

              {/* Diagnostic Service Dropdown (relative z-30) */}
              <div className="space-y-1.5 relative z-30">
                <label
                  id="service-label"
                  className="block text-xs font-semibold text-[#172B4D]"
                >
                  Diagnostic Service
                </label>
                <div className="relative">
                  <button
                    type="button"
                    aria-haspopup="listbox"
                    aria-expanded={openDropdown === 'service'}
                    aria-labelledby="service-label"
                    onClick={() =>
                      setOpenDropdown(
                        openDropdown === 'service' ? null : 'service'
                      )
                    }
                    className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-white text-sm text-[#172B4D] hover:border-[#172B4D]/40 focus:outline-none focus:ring-2 focus:ring-[#172B4D]/15 focus:border-[#172B4D] cursor-pointer"
                  >
                    <span className="font-medium truncate">{selectedService}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-500 transition-transform shrink-0 ${
                        openDropdown === 'service' ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {openDropdown === 'service' && (
                    <ul
                      role="listbox"
                      aria-labelledby="service-label"
                      className="absolute left-0 right-0 mt-1.5 bg-white rounded-xl border border-[#E2E8F0] shadow-lg py-1.5 z-40 max-h-64 overflow-y-auto"
                    >
                      {DIAGNOSTIC_SERVICES.map((service) => {
                        const isSelected = service.name === selectedService;
                        return (
                          <li key={service.id}>
                            <button
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              onClick={() => {
                                setSelectedService(service.name);
                                setOpenDropdown(null);
                              }}
                              className={`w-full flex items-center justify-between px-3.5 py-2.5 text-left text-sm transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-[#EAE4F8] text-[#172B4D] font-semibold'
                                  : 'text-[#172B4D] hover:bg-[#F0EDF8]'
                              }`}
                            >
                              <div>
                                <div>{service.name}</div>
                                <div className="text-[11px] text-slate-500 font-normal">
                                  {service.prepNote}
                                </div>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className="text-xs font-mono-tabular text-slate-500">
                                  ~{service.avgMinutes}m
                                </span>
                                {isSelected && (
                                  <Check className="w-4 h-4 text-[#172B4D]" />
                                )}
                              </div>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
                {selectedServiceMeta && (
                  <p className="text-[11px] text-slate-500">
                    Prep note: {selectedServiceMeta.prepNote}
                  </p>
                )}
              </div>

              {/* Appointment Time Slot Dropdown (relative z-20) */}
              <div className="space-y-1.5 relative z-20">
                <label
                  id="slot-label"
                  className="block text-xs font-semibold text-[#172B4D]"
                >
                  Appointment Time Slot
                </label>
                <div className="relative">
                  <button
                    type="button"
                    aria-haspopup="listbox"
                    aria-expanded={openDropdown === 'slot'}
                    aria-labelledby="slot-label"
                    onClick={() =>
                      setOpenDropdown(openDropdown === 'slot' ? null : 'slot')
                    }
                    className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-white text-sm text-[#172B4D] hover:border-[#172B4D]/40 focus:outline-none focus:ring-2 focus:ring-[#172B4D]/15 focus:border-[#172B4D] cursor-pointer"
                  >
                    <span className="flex items-center gap-2 font-medium">
                      <CalendarClock className="w-4 h-4 text-slate-500" />
                      <span className="font-mono-tabular">{selectedSlot}</span>
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-slate-500 transition-transform shrink-0 ${
                        openDropdown === 'slot' ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {openDropdown === 'slot' && (
                    <ul
                      role="listbox"
                      aria-labelledby="slot-label"
                      className="absolute left-0 right-0 mt-1.5 bg-white rounded-xl border border-[#E2E8F0] shadow-lg py-1.5 z-40 max-h-56 overflow-y-auto"
                    >
                      {APPOINTMENT_SLOTS.map((slot) => {
                        const isSelected = slot === selectedSlot;
                        return (
                          <li key={slot}>
                            <button
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              onClick={() => {
                                setSelectedSlot(slot);
                                setOpenDropdown(null);
                              }}
                              className={`w-full flex items-center justify-between px-3.5 py-2 text-left text-sm transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-[#EAE4F8] text-[#172B4D] font-semibold'
                                  : 'text-[#172B4D] hover:bg-[#F0EDF8]'
                              }`}
                            >
                              <span className="font-mono-tabular">{slot}</span>
                              {isSelected && (
                                <Check className="w-4 h-4 text-[#172B4D]" />
                              )}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </div>

              {formError && (
                <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
                  {formError}
                </div>
              )}

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#172B4D] text-white text-sm font-semibold hover:bg-[#1E3A63] transition-colors cursor-pointer"
                >
                  <span>Book Diagnostic Test &amp; Get Token</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          </section>

          {/* Right Column: Live Wing Availability + Resume Existing Token */}
          <div className="lg:col-span-5 space-y-6">
            {/* Live Diagnostic Lab Wing Availability */}
            <section className="bg-white rounded-2xl border border-[#E2E8F0] p-4 md:p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold tracking-tight text-[#172B4D]">
                    Live Diagnostic Lab Wing Availability
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Real-time load across lab wings
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-[#EAE4F8] text-[#172B4D] text-[11px] font-semibold">
                  Live
                </span>
              </div>

              <div className="space-y-3">
                {wings.map((wing) => {
                  const isClosed = wing.status === 'CLOSED';
                  const queueCount = wing.queueCount ?? wing.activeQueue ?? 0;
                  const isBusy = !isClosed && (queueCount >= 3 || wing.status === 'BUSY');
                  const pillLabel = isClosed ? 'Closed' : isBusy ? 'Busy' : 'Open';
                  const pillStyle = isClosed
                    ? 'bg-slate-100 text-slate-600 border border-slate-200'
                    : isBusy
                    ? 'bg-amber-50 text-amber-800 border border-amber-200'
                    : 'bg-emerald-50 text-emerald-700 border border-emerald-200';

                  return (
                    <div
                      key={wing.id}
                      className="p-3.5 rounded-xl border border-[#E2E8F0] bg-[#F7F8FC]/60 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-[#172B4D] truncate">
                            {wing.name}
                          </span>
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {wing.floor} · {wing.countersOpen} counters
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <div className="text-right">
                          <div className="flex items-center justify-end gap-1 text-xs font-mono-tabular font-semibold text-[#172B4D]">
                            <Users className="w-3.5 h-3.5 text-slate-400" />
                            <span>{queueCount}</span>
                          </div>
                          <div className="flex items-center justify-end gap-1 text-[11px] font-mono-tabular text-slate-500 mt-0.5">
                            <Clock className="w-3 h-3 text-slate-400" />
                            <span>~{wing.estWaitMins}m</span>
                          </div>
                        </div>
                        <span
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold ${pillStyle}`}
                        >
                          {pillLabel}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Compact Resume Existing Token */}
            <section className="bg-white rounded-2xl border border-[#E2E8F0] p-4 md:p-6 space-y-4">
              <div>
                <h2 className="text-base font-semibold tracking-tight text-[#172B4D]">
                  Resume Existing Token
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Reopen your Patient Portal using your token or phone number
                </p>
              </div>

              <form onSubmit={handleResumeSubmit} className="flex gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={resumeQuery}
                    onChange={(e) => {
                      setResumeQuery(e.target.value);
                      setResumeError('');
                    }}
                    placeholder="Token (Q101) or phone"
                    aria-label="Resume by token or phone number"
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-[#E2E8F0] bg-white text-sm font-mono-tabular text-[#172B4D] placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#172B4D]/15 focus:border-[#172B4D]"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-[#EAE4F8] text-[#172B4D] text-sm font-semibold hover:bg-[#172B4D] hover:text-white transition-colors cursor-pointer shrink-0"
                >
                  Open
                </button>
              </form>

              {resumeError && (
                <p className="text-xs text-rose-600 font-medium">{resumeError}</p>
              )}
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
