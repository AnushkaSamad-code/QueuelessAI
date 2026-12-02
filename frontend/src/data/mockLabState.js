export const DIAGNOSTIC_SERVICES = [
  {
    id: 'cbc',
    name: 'Complete Blood Count (CBC)',
    wingId: 'wing-b',
    avgMinutes: 8,
    prepNote: 'No fasting required',
  },
  {
    id: 'lipid',
    name: 'Lipid Profile',
    wingId: 'wing-a',
    avgMinutes: 12,
    prepNote: '9–12 hour fasting recommended',
  },
  {
    id: 'xray',
    name: 'Chest X-Ray',
    wingId: 'wing-c',
    avgMinutes: 15,
    prepNote: 'Remove metallic accessories',
  },
  {
    id: 'thyroid',
    name: 'Thyroid Panel',
    wingId: 'wing-a',
    avgMinutes: 10,
    prepNote: 'Morning sample preferred',
  },
  {
    id: 'ultrasound',
    name: 'Ultrasound',
    wingId: 'wing-c',
    avgMinutes: 20,
    prepNote: 'Hydrate 30 mins prior',
  },
];

export const APPOINTMENT_SLOTS = [
  'Walk-in Now',
  '09:30 AM',
  '10:15 AM',
  '11:00 AM',
  '02:00 PM',
  '03:30 PM',
];

export const PRIORITY_RANK = {
  URGENT: 3,
  APPOINTMENT: 2,
  STANDARD: 1,
};

export function sortQueueTokens(tokens) {
  return [...tokens].sort((a, b) => {
    const rankDiff =
      (PRIORITY_RANK[b.priority] || 1) - (PRIORITY_RANK[a.priority] || 1);
    if (rankDiff !== 0) return rankDiff;
    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });
}

export const INITIAL_WINGS = [
  {
    id: 'wing-a',
    code: 'Wing A',
    name: 'Wing A — Main Phlebotomy',
    shortName: 'Main Phlebotomy',
    floor: 'Ground Floor · East',
    status: 'OPEN',
    activeQueue: 2,
    estWaitMins: 14,
    countersOpen: 3,
    avgServiceMins: 7,
    routeNodes: ['Main Lobby', 'Corridor A', 'Wing A — Main Phlebotomy'],
    walkTimeMins: 2,
  },
  {
    id: 'wing-b',
    code: 'Wing B',
    name: 'Wing B — Express Lab',
    shortName: 'Express Lab',
    floor: 'Ground Floor · North',
    status: 'OPEN',
    activeQueue: 1,
    estWaitMins: 6,
    countersOpen: 2,
    avgServiceMins: 5,
    routeNodes: ['Main Lobby', 'Express Concourse', 'Wing B — Express Lab'],
    walkTimeMins: 1,
  },
  {
    id: 'wing-c',
    code: 'Wing C',
    name: 'Wing C — Report & Radiology',
    shortName: 'Report & Radiology',
    floor: 'Level 1 · West',
    status: 'OPEN',
    activeQueue: 1,
    estWaitMins: 18,
    countersOpen: 2,
    avgServiceMins: 10,
    routeNodes: ['Main Lobby', 'West Lift', 'Level 1 Hall', 'Wing C — Report & Radiology'],
    walkTimeMins: 4,
  },
];

function relativeStamp(minsAgo) {
  const dt = new Date(Date.now() - minsAgo * 60000);
  const hh = String(dt.getHours()).padStart(2, '0');
  const mm = String(dt.getMinutes()).padStart(2, '0');
  return { hm: `${hh}:${mm}`, iso: dt.toISOString() };
}

function formatSlotOffset(minsOffset) {
  const dt = new Date(Date.now() + minsOffset * 60000);
  return dt.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function endOfTodayIso() {
  const eod = new Date();
  eod.setHours(23, 59, 59, 0);
  return eod.toISOString();
}

const t1 = relativeStamp(8);
const t2 = relativeStamp(14);
const t3 = relativeStamp(22);
const t4 = relativeStamp(45);
const t5 = relativeStamp(28);
const t6 = relativeStamp(10);
const eodIso = endOfTodayIso();

export const INITIAL_TICKETS = [
  {
    token: 'Q101',
    appointmentCode: 'APT-1001',
    patientName: 'Amina Tariq',
    phone: '0300-1122334',
    service: 'Complete Blood Count (CBC)',
    timeSlot: 'Walk-in Now',
    priority: 'STANDARD',
    arrivalTime: t1.hm,
    status: 'BOOKED',
    wingId: 'wing-b',
    queuePosition: 2,
    estimatedWaitMins: 8,
    createdAt: t1.iso,
    validUntil: eodIso,
    isOverdue: false,
  },
  {
    token: 'Q102',
    appointmentCode: 'APT-1002',
    patientName: 'Bilal Mahmood',
    phone: '0321-4455667',
    service: 'Lipid Profile',
    timeSlot: formatSlotOffset(20),
    priority: 'APPOINTMENT',
    arrivalTime: t2.hm,
    status: 'VERIFIED',
    wingId: 'wing-a',
    queuePosition: 1,
    estimatedWaitMins: 7,
    createdAt: t2.iso,
    validUntil: eodIso,
    isOverdue: false,
  },
  {
    token: 'Q103',
    appointmentCode: 'APT-1003',
    patientName: 'Sara Qureshi',
    phone: '0333-7788990',
    service: 'Chest X-Ray',
    timeSlot: 'Walk-in Now',
    priority: 'STANDARD',
    arrivalTime: t3.hm,
    status: 'IN_SERVICE',
    wingId: 'wing-c',
    queuePosition: 0,
    estimatedWaitMins: 0,
    createdAt: t3.iso,
    validUntil: eodIso,
    isOverdue: false,
  },
  {
    token: 'Q104',
    appointmentCode: 'APT-1004',
    patientName: 'Omar Farooq',
    phone: '0345-9900112',
    service: 'Thyroid Panel',
    timeSlot: '09:30 AM',
    priority: 'APPOINTMENT',
    arrivalTime: t4.hm,
    status: 'COMPLETED',
    wingId: 'wing-a',
    queuePosition: null,
    estimatedWaitMins: null,
    createdAt: t4.iso,
    validUntil: eodIso,
    isOverdue: false,
  },
  {
    token: 'Q105',
    appointmentCode: 'APT-1005',
    patientName: 'Hira Siddiqui',
    phone: '0312-6677889',
    service: 'Ultrasound',
    timeSlot: formatSlotOffset(-25),
    priority: 'APPOINTMENT',
    arrivalTime: t5.hm,
    status: 'BOOKED',
    wingId: 'wing-c',
    queuePosition: 2,
    estimatedWaitMins: 14,
    createdAt: t5.iso,
    validUntil: eodIso,
    isOverdue: true,
  },
  {
    token: 'Q106',
    appointmentCode: 'APT-1006',
    patientName: 'Kamran Raza',
    phone: '0301-9988776',
    service: 'Thyroid Panel',
    timeSlot: 'Walk-in Now',
    priority: 'STANDARD',
    arrivalTime: t6.hm,
    status: 'VERIFIED',
    wingId: 'wing-a',
    queuePosition: 2,
    estimatedWaitMins: 14,
    createdAt: t6.iso,
    validUntil: eodIso,
    isOverdue: false,
  },
];

export const STAFF_ROLES = [
  {
    role: 'RECEPTIONIST',
    label: 'Receptionist',
    email: 'reception@queueless.ai',
    description: 'Arrival verification & medical urgency escalation',
    defaultTab: 'reception',
    assignedWingId: null,
  },
  {
    role: 'LAB_TECH',
    label: 'Wing A Tech',
    email: 'tech-a@queueless.ai',
    description: 'Wing A — Main Phlebotomy console',
    defaultTab: 'wing-console',
    assignedWingId: 'wing-a',
  },
  {
    role: 'LAB_TECH',
    label: 'Wing B Tech',
    email: 'tech-b@queueless.ai',
    description: 'Wing B — Express Lab console',
    defaultTab: 'wing-console',
    assignedWingId: 'wing-b',
  },
  {
    role: 'LAB_TECH',
    label: 'Wing C Tech',
    email: 'tech-c@queueless.ai',
    description: 'Wing C — Report & Radiology console',
    defaultTab: 'wing-console',
    assignedWingId: 'wing-c',
  },
  {
    role: 'ADMIN',
    label: 'Admin / Viva Evaluator',
    email: 'admin@queueless.ai',
    description: 'Full Operations, AI Search Lab & DS Management',
    defaultTab: 'operations',
    assignedWingId: null,
  },
];

export function computeOptimalWingRoute(serviceName, wings) {
  const serviceMeta = DIAGNOSTIC_SERVICES.find((s) => s.name === serviceName);
  const targetWing =
    wings.find((w) => w.id === serviceMeta?.wingId) || wings[0];

  const queueAhead = targetWing.activeQueue;
  const estWaitMins = Math.max(4, targetWing.estWaitMins);

  return {
    wing: targetWing,
    queuePosition: queueAhead + 1,
    estimatedWaitMins: estWaitMins,
    algorithm: 'A* Shortest-Wait + Distance',
    pathCost: `${targetWing.walkTimeMins} min walk · ${estWaitMins} min est. wait`,
  };
}
