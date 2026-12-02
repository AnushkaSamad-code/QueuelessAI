import React, { useEffect, useState } from 'react';
import {
  callNextApi,
  checkBackendHealth,
  checkInLateApi,
  completeServiceApi,
  createBookingApi,
  escalateUrgencyApi,
  expireTicketApi,
  fetchLabState,
  registerWalkInApi,
  startServiceApi,
  toggleWingStatusApi,
  updateServiceDurationApi,
  verifyArrivalApi,
} from './api/client';
import AiSearchLab from './components/AiSearchLab';
import DsAndAdminLab from './components/DsAndAdminLab';
import LandingBooking from './components/LandingBooking';
import OperationsDashboard from './components/OperationsDashboard';
import PatientPortal from './components/PatientPortal';
import ReceptionDesk from './components/ReceptionDesk';
import Sidebar from './components/Sidebar';
import StaffLoginModal from './components/StaffLoginModal';
import WingConsole from './components/WingConsole';
import {
  computeOptimalWingRoute,
  DIAGNOSTIC_SERVICES,
  INITIAL_TICKETS,
  INITIAL_WINGS,
  sortQueueTokens,
} from './data/mockLabState';

const ACTIVE_PATIENT_STORAGE_KEY = 'queueless_active_patient';
const STAFF_SESSION_STORAGE_KEY = 'queueless_staff_session';

function recomputeQueueState(nextTickets, prevWings) {
  const updatedWings = prevWings.map((wing) => {
    const waiting = sortQueueTokens(
      nextTickets.filter((t) => t.wingId === wing.id && t.status === 'VERIFIED')
    );
    const activeCount = waiting.length;
    const estWaitMins =
      activeCount === 0 ? 4 : activeCount * (wing.avgServiceMins || 7);

    let nextStatus = wing.status;
    if (wing.status !== 'CLOSED') {
      nextStatus = activeCount >= 3 ? 'BUSY' : 'OPEN';
    }

    return {
      ...wing,
      activeQueue: activeCount,
      estWaitMins,
      status: nextStatus,
    };
  });

  const positionLookup = {};
  updatedWings.forEach((wing) => {
    const waiting = sortQueueTokens(
      nextTickets.filter((t) => t.wingId === wing.id && t.status === 'VERIFIED')
    );
    waiting.forEach((t, idx) => {
      positionLookup[t.token] = {
        queuePosition: idx + 1,
        estimatedWaitMins: (idx + 1) * (wing.avgServiceMins || 7),
      };
    });
  });

  const syncedTickets = nextTickets.map((t) => {
    if (t.status === 'COMPLETED' || t.status === 'EXPIRED') {
      return { ...t, queuePosition: null, estimatedWaitMins: null };
    }
    if (t.status === 'IN_SERVICE' || t.status === 'CALLED') {
      return { ...t, queuePosition: 0, estimatedWaitMins: 0 };
    }
    if (t.status === 'VERIFIED' && positionLookup[t.token]) {
      return {
        ...t,
        queuePosition: positionLookup[t.token].queuePosition,
        estimatedWaitMins: positionLookup[t.token].estimatedWaitMins,
      };
    }
    return t;
  });

  return { syncedTickets, updatedWings };
}

function readStoredActiveToken() {
  try {
    return localStorage.getItem(ACTIVE_PATIENT_STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

function writeStoredActiveToken(token) {
  try {
    if (token) {
      localStorage.setItem(ACTIVE_PATIENT_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(ACTIVE_PATIENT_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

function readStoredStaffSession() {
  try {
    const raw = localStorage.getItem(STAFF_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.role ? parsed : null;
  } catch {
    return null;
  }
}

function writeStoredStaffSession(session) {
  try {
    if (session) {
      localStorage.setItem(STAFF_SESSION_STORAGE_KEY, JSON.stringify(session));
    } else {
      localStorage.removeItem(STAFF_SESSION_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export default function App() {
  const [wings, setWings] = useState(INITIAL_WINGS);
  const [services, setServices] = useState(DIAGNOSTIC_SERVICES);
  const [tickets, setTickets] = useState(INITIAL_TICKETS);
  const [backendOnline, setBackendOnline] = useState(false);
  const [rerouteNotice, setRerouteNotice] = useState('');

  const [savedToken, setSavedToken] = useState(() => readStoredActiveToken());
  const [isViewingPortal, setIsViewingPortal] = useState(() =>
    Boolean(readStoredActiveToken())
  );

  const [staffSession, setStaffSession] = useState(() =>
    readStoredStaffSession()
  );
  const [activeTab, setActiveTab] = useState(
    () => readStoredStaffSession()?.activeTab || 'reception'
  );
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);

  const applyServerState = (statePayload) => {
    if (!statePayload) return;
    if (Array.isArray(statePayload.wings)) setWings(statePayload.wings);
    if (Array.isArray(statePayload.services)) setServices(statePayload.services);
    if (Array.isArray(statePayload.tickets)) setTickets(statePayload.tickets);
  };

  useEffect(() => {
    let active = true;
    const pollHealthAndState = async () => {
      try {
        await checkBackendHealth();
        if (!active) return;
        setBackendOnline(true);
        const stateData = await fetchLabState();
        if (active) applyServerState(stateData);
      } catch {
        if (active) setBackendOnline(false);
      }
    };
    pollHealthAndState();
    return () => {
      active = false;
    };
  }, []);

  const activeTicket = tickets.find((t) => t.token === savedToken) || null;

  useEffect(() => {
    if (savedToken && !activeTicket) {
      writeStoredActiveToken(null);
      setSavedToken(null);
      setIsViewingPortal(false);
    }
  }, [savedToken, activeTicket]);

  const applyTicketUpdate = (updater) => {
    setTickets((prevTickets) => {
      const nextTickets = updater(prevTickets);
      const { syncedTickets, updatedWings } = recomputeQueueState(
        nextTickets,
        wings
      );
      setWings(updatedWings);
      return syncedTickets;
    });
  };

  const syncMutation = (apiCall) => {
    apiCall()
      .then((res) => {
        setBackendOnline(true);
        if (res?.state) applyServerState(res.state);
        return res;
      })
      .catch(() => {
        // Offline fallback for patient flow
      });
  };

  const handleCreateBooking = ({ patientName, phone, service, timeSlot }) => {
    const nextNumber = 101 + tickets.length;
    const nextAptNumber = 1001 + tickets.length;
    const routing = computeOptimalWingRoute(service, wings);
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const eod = new Date(now);
    eod.setHours(23, 59, 59, 0);

    const newTicket = {
      token: `Q${nextNumber}`,
      appointmentCode: `APT-${nextAptNumber}`,
      patientName,
      phone,
      service,
      timeSlot,
      priority: timeSlot === 'Walk-in Now' ? 'STANDARD' : 'APPOINTMENT',
      arrivalTime: `${hh}:${mm}`,
      status: 'BOOKED',
      wingId: routing.wing.id,
      queuePosition: routing.queuePosition,
      estimatedWaitMins: routing.estimatedWaitMins,
      createdAt: now.toISOString(),
      validUntil: eod.toISOString(),
      isOverdue: false,
    };

    applyTicketUpdate((prev) => [newTicket, ...prev]);
    writeStoredActiveToken(newTicket.token);
    setSavedToken(newTicket.token);
    setIsViewingPortal(true);

    createBookingApi({ patientName, phone, service, timeSlot })
      .then((res) => {
        setBackendOnline(true);
        if (res?.state) applyServerState(res.state);
        if (res?.token) {
          writeStoredActiveToken(res.token);
          setSavedToken(res.token);
        }
      })
      .catch(() => {});
  };

  const handleResumeTicket = (query) => {
    const normalized = query.trim().toLowerCase();
    const match = tickets.find(
      (t) =>
        t.token.toLowerCase() === normalized ||
        t.appointmentCode.toLowerCase() === normalized ||
        t.phone.toLowerCase() === normalized
    );
    if (!match) return false;
    writeStoredActiveToken(match.token);
    setSavedToken(match.token);
    setIsViewingPortal(true);
    return true;
  };

  // Phase 2 & Walk-In Operations Handlers
  const handleVerifyArrival = (token) => {
    applyTicketUpdate((prev) =>
      prev.map((t) =>
        t.token === token && t.status === 'BOOKED'
          ? { ...t, status: 'VERIFIED', isOverdue: false }
          : t
      )
    );
    syncMutation(() => verifyArrivalApi(token));
  };

  const handleExpireTicket = (token) => {
    applyTicketUpdate((prev) =>
      prev.map((t) =>
        t.token === token && t.status === 'BOOKED'
          ? {
              ...t,
              status: 'EXPIRED',
              isOverdue: false,
              queuePosition: null,
              estimatedWaitMins: null,
            }
          : t
      )
    );
    syncMutation(() => expireTicketApi(token));
  };

  const handleCheckInLate = (token) => {
    applyTicketUpdate((prev) =>
      prev.map((t) =>
        t.token === token && t.status === 'BOOKED'
          ? { ...t, status: 'VERIFIED', priority: 'STANDARD', isOverdue: false }
          : t
      )
    );
    syncMutation(() => checkInLateApi(token));
  };

  const handleRegisterWalkIn = ({ patientName, phone, service }) => {
    const nextNumber = 101 + tickets.length;
    const nextAptNumber = 1001 + tickets.length;
    const routing = computeOptimalWingRoute(service, wings);
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const eod = new Date(now);
    eod.setHours(23, 59, 59, 0);

    const newTicket = {
      token: `Q${nextNumber}`,
      appointmentCode: `APT-${nextAptNumber}`,
      patientName,
      phone,
      service,
      timeSlot: 'Walk-in Now',
      priority: 'STANDARD',
      arrivalTime: `${hh}:${mm}`,
      status: 'VERIFIED',
      wingId: routing.wing.id,
      queuePosition: routing.queuePosition,
      estimatedWaitMins: routing.estimatedWaitMins,
      createdAt: now.toISOString(),
      validUntil: eod.toISOString(),
      isOverdue: false,
    };

    applyTicketUpdate((prev) => [newTicket, ...prev]);
    syncMutation(() => registerWalkInApi({ patientName, phone, service }));
    return newTicket.token;
  };

  const handleEscalateUrgency = (token) => {
    applyTicketUpdate((prev) =>
      prev.map((t) => (t.token === token ? { ...t, priority: 'URGENT' } : t))
    );
    syncMutation(() => escalateUrgencyApi(token));
  };

  const handleCallNext = (wingId) => {
    applyTicketUpdate((prev) => {
      const hasActive = prev.some(
        (t) =>
          t.wingId === wingId &&
          (t.status === 'IN_SERVICE' || t.status === 'CALLED')
      );
      if (hasActive) return prev;

      const waiting = sortQueueTokens(
        prev.filter((t) => t.wingId === wingId && t.status === 'VERIFIED')
      );
      if (waiting.length === 0) return prev;

      const nextToken = waiting[0].token;
      return prev.map((t) =>
        t.token === nextToken ? { ...t, status: 'CALLED' } : t
      );
    });
    syncMutation(() => callNextApi(wingId));
  };

  const handleStartService = (token) => {
    applyTicketUpdate((prev) =>
      prev.map((t) =>
        t.token === token && t.status === 'CALLED'
          ? { ...t, status: 'IN_SERVICE' }
          : t
      )
    );
    syncMutation(() => startServiceApi(token));
  };

  const handleCompleteService = (token) => {
    applyTicketUpdate((prev) =>
      prev.map((t) =>
        t.token === token
          ? {
              ...t,
              status: 'COMPLETED',
              queuePosition: null,
              estimatedWaitMins: null,
            }
          : t
      )
    );
    syncMutation(() => completeServiceApi(token));
  };

  // Phase 3 Admin Wing & Service Handlers (with Auto-Rerouting)
  const handleToggleWingStatus = (wingId) => {
    const targetWing = wings.find((w) => w.id === wingId);
    if (!targetWing) return;

    const openWings = wings.filter((w) => w.status !== 'CLOSED');
    const isClosing = targetWing.status !== 'CLOSED';
    if (isClosing && openWings.length <= 1) {
      setRerouteNotice('Cannot close the last remaining open wing.');
      setTimeout(() => setRerouteNotice(''), 3500);
      return;
    }

    if (isClosing) {
      const remainingOpen = openWings
        .filter((w) => w.id !== wingId)
        .sort((a, b) => a.activeQueue - b.activeQueue);
      const fallbackWing = remainingOpen[0];
      let reroutedLocal = 0;

      const nextWings = wings.map((w) =>
        w.id === wingId ? { ...w, status: 'CLOSED' } : w
      );
      const nextTickets = tickets.map((t) => {
        if (
          t.wingId === wingId &&
          (t.status === 'BOOKED' || t.status === 'VERIFIED') &&
          fallbackWing
        ) {
          reroutedLocal += 1;
          return { ...t, wingId: fallbackWing.id };
        }
        return t;
      });
      const { syncedTickets, updatedWings } = recomputeQueueState(
        nextTickets,
        nextWings
      );
      setTickets(syncedTickets);
      setWings(updatedWings);
      if (fallbackWing) {
        setRerouteNotice(
          `${targetWing.code} closed — ${reroutedLocal} waiting patient${
            reroutedLocal === 1 ? '' : 's'
          } re-routed to ${fallbackWing.name}.`
        );
      }
    } else {
      setWings((prev) =>
        prev.map((w) =>
          w.id === wingId
            ? { ...w, status: w.activeQueue >= 3 ? 'BUSY' : 'OPEN' }
            : w
        )
      );
      setRerouteNotice(`${targetWing.name} re-opened for intake.`);
    }

    toggleWingStatusApi(wingId)
      .then((res) => {
        if (res?.state) applyServerState(res.state);
        if (typeof res?.reroutedCount === 'number' && isClosing) {
          setRerouteNotice(
            `${targetWing.code} closed — ${res.reroutedCount} waiting patient${
              res.reroutedCount === 1 ? '' : 's'
            } re-routed to ${res.targetWingName}.`
          );
        }
      })
      .catch(() => {});

    setTimeout(() => setRerouteNotice(''), 4500);
  };

  const handleUpdateServiceDuration = (serviceId, nextMinutes) => {
    setServices((prev) =>
      prev.map((s) =>
        s.id === serviceId ? { ...s, avgMinutes: nextMinutes } : s
      )
    );
    syncMutation(() => updateServiceDurationApi(serviceId, nextMinutes));
  };

  const handleStaffLogin = (roleInfo) => {
    if (!backendOnline) return;
    const nextSession = {
      role: roleInfo.role,
      email: roleInfo.email,
      label: roleInfo.label,
      assignedWingId: roleInfo.assignedWingId || null,
      activeTab: roleInfo.defaultTab,
    };
    writeStoredStaffSession(nextSession);
    setStaffSession(nextSession);
    setActiveTab(roleInfo.defaultTab);
    setIsLoginModalOpen(false);
  };

  const handleSelectStaffTab = (nextTab) => {
    setActiveTab(nextTab);
    if (staffSession) {
      const updated = { ...staffSession, activeTab: nextTab };
      setStaffSession(updated);
      writeStoredStaffSession(updated);
    }
  };

  const handleLogout = () => {
    writeStoredStaffSession(null);
    setStaffSession(null);
    setIsViewingPortal(false);
  };

  // Staff / Admin Shell (Pinned Sidebar + Independent Main Scroll)
  if (staffSession) {
    return (
      <div className="min-h-screen md:h-screen md:overflow-hidden flex flex-col md:flex-row bg-[#F7F8FC] text-[#172B4D]">
        <Sidebar
          userRole={staffSession.role}
          userLabel={staffSession.label}
          userEmail={staffSession.email}
          activeTab={activeTab}
          onSelectTab={handleSelectStaffTab}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          onLogout={handleLogout}
        />

        <main className="flex-1 min-w-0 md:h-screen px-4 py-5 md:p-8 overflow-y-auto">
          <div className="max-w-6xl mx-auto">
            {activeTab === 'operations' && staffSession.role === 'ADMIN' && (
              <OperationsDashboard
                tickets={tickets}
                onNavigate={handleSelectStaffTab}
              />
            )}

            {activeTab === 'reception' &&
              (staffSession.role === 'RECEPTIONIST' ||
                staffSession.role === 'ADMIN') && (
                <ReceptionDesk
                  tickets={tickets}
                  wings={wings}
                  onVerifyArrival={handleVerifyArrival}
                  onEscalateUrgency={handleEscalateUrgency}
                  onRegisterWalkIn={handleRegisterWalkIn}
                  onExpireTicket={handleExpireTicket}
                  onCheckInLate={handleCheckInLate}
                />
              )}

            {activeTab === 'wing-console' &&
              (staffSession.role === 'LAB_TECH' ||
                staffSession.role === 'ADMIN') && (
                <WingConsole
                  wings={wings}
                  tickets={tickets}
                  assignedWingId={staffSession.assignedWingId}
                  onCallNext={handleCallNext}
                  onStartService={handleStartService}
                  onCompleteService={handleCompleteService}
                />
              )}

            {activeTab === 'ai-search' && staffSession.role === 'ADMIN' && (
              <AiSearchLab wings={wings} tickets={tickets} />
            )}

            {activeTab === 'ds-admin' && staffSession.role === 'ADMIN' && (
              <DsAndAdminLab
                tickets={tickets}
                wings={wings}
                services={services}
                rerouteNotice={rerouteNotice}
                onToggleWingStatus={handleToggleWingStatus}
                onUpdateServiceDuration={handleUpdateServiceDuration}
              />
            )}
          </div>
        </main>
      </div>
    );
  }

  // Screen 2: Patient Portal
  if (isViewingPortal && activeTicket) {
    return (
      <PatientPortal
        ticket={activeTicket}
        wings={wings}
        onExitPortal={() => {
          writeStoredActiveToken(null);
          setSavedToken(null);
          setIsViewingPortal(false);
        }}
      />
    );
  }

  // Screen 1: Patient Entry & Instant Diagnostic Booking
  return (
    <>
      <LandingBooking
        wings={wings}
        backendOnline={backendOnline}
        savedActiveTicket={activeTicket}
        onReturnToPortal={() => setIsViewingPortal(true)}
        onCreateBooking={handleCreateBooking}
        onResumeTicket={handleResumeTicket}
        onOpenStaffLogin={() => setIsLoginModalOpen(true)}
      />
      <StaffLoginModal
        isOpen={isLoginModalOpen}
        backendOnline={backendOnline}
        onClose={() => setIsLoginModalOpen(false)}
        onLogin={handleStaffLogin}
      />
    </>
  );
}
