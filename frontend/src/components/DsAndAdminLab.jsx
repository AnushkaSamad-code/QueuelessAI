import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Database,
  Power,
  RotateCcw,
  Settings,
} from 'lucide-react';
import { PRIORITY_RANK } from '../data/mockLabState';

const WORKSPACE_TABS = [
  { id: 'ds', label: 'Data Structures Visualizer', icon: Database },
  { id: 'admin', label: 'Wings & Services Admin', icon: Settings },
  { id: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
];

const DS_TABS = [
  { id: 'array', label: 'Array (TokenArray)' },
  { id: 'linked-list', label: 'Linked List (ServiceLinkedList)' },
  { id: 'priority-queue', label: 'Priority Queue (Min-Heap)' },
  { id: 'bst', label: 'Binary Search Tree (TokenBST)' },
];

const BIG_O_META = {
  array: [
    { op: 'Access by Index', time: 'O(1)' },
    { op: 'Search (Linear)', time: 'O(n)' },
    { op: 'Insert / Delete (Shift)', time: 'O(n)' },
    { op: 'Traverse', time: 'O(n)' },
  ],
  'linked-list': [
    { op: 'Insert Head', time: 'O(1)' },
    { op: 'Insert Tail / Pos', time: 'O(n)' },
    { op: 'Delete Node', time: 'O(n)' },
    { op: 'Search', time: 'O(n)' },
  ],
  'priority-queue': [
    { op: 'Peek Min', time: 'O(1)' },
    { op: 'Enqueue (Heapify Up)', time: 'O(log n)' },
    { op: 'Dequeue Min (Heapify Down)', time: 'O(log n)' },
    { op: 'Update Priority', time: 'O(n)' },
  ],
  bst: [
    { op: 'Search (Avg / Worst)', time: 'O(log n) / O(n)' },
    { op: 'Insert (Avg)', time: 'O(log n)' },
    { op: 'Delete (Avg)', time: 'O(log n)' },
    { op: 'Traversals (In/Pre/Post)', time: 'O(n)' },
  ],
};

// --- BST Pure Helpers ---
function insertBst(root, val) {
  if (!root) return { val, left: null, right: null };
  if (val < root.val) return { ...root, left: insertBst(root.left, val) };
  if (val > root.val) return { ...root, right: insertBst(root.right, val) };
  return root;
}

function deleteBst(root, val) {
  if (!root) return null;
  if (val < root.val) return { ...root, left: deleteBst(root.left, val) };
  if (val > root.val) return { ...root, right: deleteBst(root.right, val) };
  if (!root.left) return root.right;
  if (!root.right) return root.left;
  let succ = root.right;
  while (succ.left) succ = succ.left;
  return { ...root, val: succ.val, right: deleteBst(root.right, succ.val) };
}

function searchBstPath(root, val, path = []) {
  if (!root) return { found: false, path };
  const nextPath = [...path, root.val];
  if (root.val === val) return { found: true, path: nextPath };
  if (val < root.val) return searchBstPath(root.left, val, nextPath);
  return searchBstPath(root.right, val, nextPath);
}

function traverseBst(root) {
  const inorder = [];
  const preorder = [];
  const postorder = [];
  const walk = (n) => {
    if (!n) return;
    preorder.push(n.val);
    walk(n.left);
    inorder.push(n.val);
    walk(n.right);
    postorder.push(n.val);
  };
  walk(root);
  return { inorder, preorder, postorder };
}

function layoutBst(root, x = 320, y = 44, dx = 140, nodes = [], edges = []) {
  if (!root) return { nodes, edges };
  nodes.push({ val: root.val, x, y });
  if (root.left) {
    const lx = x - dx;
    const ly = y + 72;
    edges.push({ x1: x, y1: y, x2: lx, y2: ly });
    layoutBst(root.left, lx, ly, Math.max(48, dx * 0.54), nodes, edges);
  }
  if (root.right) {
    const rx = x + dx;
    const ry = y + 72;
    edges.push({ x1: x, y1: y, x2: rx, y2: ry });
    layoutBst(root.right, rx, ry, Math.max(48, dx * 0.54), nodes, edges);
  }
  return { nodes, edges };
}

// --- Min-Heap Helpers ---
function compareHeapItems(a, b) {
  const rankA = 4 - (PRIORITY_RANK[a.priority] || 1); // URGENT=1, APPOINTMENT=2, STANDARD=3
  const rankB = 4 - (PRIORITY_RANK[b.priority] || 1);
  if (rankA !== rankB) return rankA - rankB;
  return a.arrivalTime.localeCompare(b.arrivalTime);
}

function heapifyArray(arr) {
  const copy = [...arr];
  copy.sort(compareHeapItems);
  return copy;
}

export default function DsAndAdminLab({
  tickets,
  wings,
  services,
  rerouteNotice = '',
  onToggleWingStatus,
  onUpdateServiceDuration,
}) {
  const [workspaceTab, setWorkspaceTab] = useState('ds');
  const [dsTab, setDsTab] = useState('array');
  const [resetNotice, setResetNotice] = useState('');

  // --- DS 1: Array State ---
  const [arrayItems, setArrayItems] = useState(() =>
    tickets.map((t) => t.token)
  );
  const [arrInput, setArrInput] = useState('Q107');
  const [arrIndex, setArrIndex] = useState('1');
  const [arrHighlight, setArrHighlight] = useState(null);
  const [arrLog, setArrLog] = useState('Initialized TokenArray from live queue.');

  // --- DS 2: Linked List State ---
  const [llWingId, setLlWingId] = useState('wing-a');
  const [llLists, setLlLists] = useState(() => {
    const map = {};
    wings.forEach((w) => {
      map[w.id] = tickets
        .filter((t) => t.wingId === w.id)
        .map((t) => t.token);
    });
    return map;
  });
  const [llInput, setLlInput] = useState('Q108');
  const [llPos, setLlPos] = useState('1');
  const [llHighlight, setLlHighlight] = useState(null);
  const [llLog, setLlLog] = useState('Initialized ServiceLinkedList per wing.');

  // --- DS 3: Priority Queue State ---
  const [heapItems, setHeapItems] = useState(() =>
    heapifyArray(
      tickets.slice(0, 5).map((t) => ({
        token: t.token,
        priority: t.priority || 'STANDARD',
        arrivalTime: t.arrivalTime || '18:00',
      }))
    )
  );
  const [pqToken, setPqToken] = useState('Q109');
  const [pqPriority, setPqPriority] = useState('URGENT');
  const [pqLog, setPqLog] = useState(
    'Initialized Min-Heap (1=URGENT, 2=APPOINTMENT, 3=STANDARD).'
  );

  // --- DS 4: BST State ---
  const [bstRoot, setBstRoot] = useState(() => {
    let r = null;
    [104, 102, 106, 101, 103, 105].forEach((n) => {
      r = insertBst(r, n);
    });
    return r;
  });
  const [bstInput, setBstInput] = useState('107');
  const [bstSearchPath, setBstSearchPath] = useState([]);
  const [bstLog, setBstLog] = useState('Initialized TokenBST with live token IDs.');

  const handleResetPlayground = () => {
    setArrayItems(tickets.map((t) => t.token));
    setArrHighlight(null);
    setArrLog('Reset TokenArray to live queue.');

    const nextLl = {};
    wings.forEach((w) => {
      nextLl[w.id] = tickets
        .filter((t) => t.wingId === w.id)
        .map((t) => t.token);
    });
    setLlLists(nextLl);
    setLlHighlight(null);
    setLlLog('Reset ServiceLinkedList to live wing queues.');

    setHeapItems(
      heapifyArray(
        tickets.slice(0, 5).map((t) => ({
          token: t.token,
          priority: t.priority || 'STANDARD',
          arrivalTime: t.arrivalTime || '18:00',
        }))
      )
    );
    setPqLog('Reset Priority Queue to live queue.');

    let r = null;
    tickets.forEach((t) => {
      const num = parseInt(t.token.replace(/\D/g, ''), 10);
      if (!Number.isNaN(num)) r = insertBst(r, num);
    });
    setBstRoot(r);
    setBstSearchPath([]);
    setBstLog('Reset TokenBST to live token IDs.');

    setResetNotice('Playground synced to live queue state.');
    setTimeout(() => setResetNotice(''), 2500);
  };

  // --- Array Operations ---
  const handleArrInsert = () => {
    const val = arrInput.trim().toUpperCase();
    if (!val) return;
    const idx = Math.max(0, Math.min(arrayItems.length, parseInt(arrIndex, 10) || 0));
    const next = [...arrayItems];
    next.splice(idx, 0, val);
    setArrayItems(next);
    setArrHighlight(idx);
    setArrLog(`Inserted ${val} at index [${idx}] (shifted ${next.length - 1 - idx} elements).`);
  };

  const handleArrDelete = () => {
    const idx = parseInt(arrIndex, 10);
    if (Number.isNaN(idx) || idx < 0 || idx >= arrayItems.length) {
      setArrLog('Invalid index for Delete.');
      return;
    }
    const removed = arrayItems[idx];
    const next = arrayItems.filter((_, i) => i !== idx);
    setArrayItems(next);
    setArrHighlight(null);
    setArrLog(`Deleted ${removed} from index [${idx}] with left-shift.`);
  };

  const handleArrSearch = () => {
    const val = arrInput.trim().toUpperCase();
    const idx = arrayItems.indexOf(val);
    setArrHighlight(idx >= 0 ? idx : null);
    setArrLog(
      idx >= 0
        ? `Found ${val} at index [${idx}].`
        : `${val} not found in TokenArray.`
    );
  };

  const handleArrUpdate = () => {
    const val = arrInput.trim().toUpperCase();
    const idx = parseInt(arrIndex, 10);
    if (!val || Number.isNaN(idx) || idx < 0 || idx >= arrayItems.length) {
      setArrLog('Provide valid token and index for Update.');
      return;
    }
    const next = [...arrayItems];
    const prevVal = next[idx];
    next[idx] = val;
    setArrayItems(next);
    setArrHighlight(idx);
    setArrLog(`Updated index [${idx}] from ${prevVal} → ${val}.`);
  };

  const handleArrTraverse = () => {
    setArrHighlight(null);
    setArrLog(`Traverse: [${arrayItems.join(', ')}] (${arrayItems.length} slots).`);
  };

  // --- Linked List Operations ---
  const currentLl = llLists[llWingId] || [];
  const updateCurrentLl = (nextList) =>
    setLlLists((prev) => ({ ...prev, [llWingId]: nextList }));

  const handleLlInsertHead = () => {
    const val = llInput.trim().toUpperCase();
    if (!val) return;
    updateCurrentLl([val, ...currentLl]);
    setLlHighlight(0);
    setLlLog(`Inserted ${val} at HEAD of ${llWingId}.`);
  };

  const handleLlInsertTail = () => {
    const val = llInput.trim().toUpperCase();
    if (!val) return;
    const next = [...currentLl, val];
    updateCurrentLl(next);
    setLlHighlight(next.length - 1);
    setLlLog(`Inserted ${val} at TAIL of ${llWingId}.`);
  };

  const handleLlInsertPos = () => {
    const val = llInput.trim().toUpperCase();
    if (!val) return;
    const pos = Math.max(0, Math.min(currentLl.length, parseInt(llPos, 10) || 0));
    const next = [...currentLl];
    next.splice(pos, 0, val);
    updateCurrentLl(next);
    setLlHighlight(pos);
    setLlLog(`Inserted ${val} at position ${pos}.`);
  };

  const handleLlDelete = () => {
    const val = llInput.trim().toUpperCase();
    const idx = currentLl.indexOf(val);
    if (idx === -1) {
      setLlLog(`${val} not found in list.`);
      return;
    }
    updateCurrentLl(currentLl.filter((_, i) => i !== idx));
    setLlHighlight(null);
    setLlLog(`Deleted node ${val} and relinked pointers.`);
  };

  const handleLlSearch = () => {
    const val = llInput.trim().toUpperCase();
    const idx = currentLl.indexOf(val);
    setLlHighlight(idx >= 0 ? idx : null);
    setLlLog(
      idx >= 0 ? `Found ${val} at node #${idx}.` : `${val} not found in list.`
    );
  };

  // --- Priority Queue Operations ---
  const handlePqEnqueue = () => {
    const tok = pqToken.trim().toUpperCase();
    if (!tok) return;
    const now = new Date();
    const arrivalTime = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;
    const next = heapifyArray([
      ...heapItems.filter((i) => i.token !== tok),
      { token: tok, priority: pqPriority, arrivalTime },
    ]);
    setHeapItems(next);
    setPqLog(`Enqueued ${tok} (${pqPriority}) and restored Min-Heap.`);
  };

  const handlePqDequeueMin = () => {
    if (heapItems.length === 0) {
      setPqLog('Heap is empty.');
      return;
    }
    const [minItem, ...rest] = heapItems;
    setHeapItems(heapifyArray(rest));
    setPqLog(`Dequeued Min: ${minItem.token} (${minItem.priority}).`);
  };

  const handlePqPeek = () => {
    if (heapItems.length === 0) {
      setPqLog('Heap is empty.');
      return;
    }
    const top = heapItems[0];
    setPqLog(`Peek Min: ${top.token} (${top.priority}, arrival ${top.arrivalTime}).`);
  };

  const handlePqUpdatePriority = () => {
    const tok = pqToken.trim().toUpperCase();
    const exists = heapItems.some((i) => i.token === tok);
    if (!exists) {
      setPqLog(`${tok} not in heap.`);
      return;
    }
    const next = heapifyArray(
      heapItems.map((i) =>
        i.token === tok ? { ...i, priority: pqPriority } : i
      )
    );
    setHeapItems(next);
    setPqLog(`Updated ${tok} priority → ${pqPriority} and re-heapified.`);
  };

  // --- BST Operations ---
  const bstTraversals = useMemo(() => traverseBst(bstRoot), [bstRoot]);
  const bstLayout = useMemo(() => layoutBst(bstRoot), [bstRoot]);

  const handleBstInsert = () => {
    const num = parseInt(bstInput, 10);
    if (Number.isNaN(num)) return;
    setBstRoot((r) => insertBst(r, num));
    setBstSearchPath([]);
    setBstLog(`Inserted key ${num} into TokenBST.`);
  };

  const handleBstSearch = () => {
    const num = parseInt(bstInput, 10);
    if (Number.isNaN(num)) return;
    const res = searchBstPath(bstRoot, num);
    setBstSearchPath(res.path);
    setBstLog(
      res.found
        ? `Found ${num} along path: ${res.path.join(' → ')}`
        : `${num} not found (visited: ${res.path.join(' → ') || 'empty'})`
    );
  };

  const handleBstDelete = () => {
    const num = parseInt(bstInput, 10);
    if (Number.isNaN(num)) return;
    setBstRoot((r) => deleteBst(r, num));
    setBstSearchPath([]);
    setBstLog(`Deleted key ${num} from TokenBST.`);
  };

  // --- Reports Metrics ---
  const totalTickets = tickets.length;
  const completedCount = tickets.filter((t) => t.status === 'COMPLETED').length;
  const activeCount = totalTickets - completedCount;
  const priorityCounts = {
    URGENT: tickets.filter((t) => t.priority === 'URGENT').length,
    APPOINTMENT: tickets.filter((t) => t.priority === 'APPOINTMENT').length,
    STANDARD: tickets.filter((t) => t.priority === 'STANDARD').length,
  };

  return (
    <div className="space-y-6">
      {/* Header + Workspace Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Management &amp; Academic Lab
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#172B4D] mt-0.5">
            DS &amp; Admin Lab
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 bg-white p-1.5 rounded-2xl border border-[#E2E8F0]">
          {WORKSPACE_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = workspaceTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setWorkspaceTab(tab.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#EAE4F8] text-[#172B4D]'
                    : 'text-slate-600 hover:bg-[#F0EDF8]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* SUB-TAB 1: DATA STRUCTURES VISUALIZER */}
      {workspaceTab === 'ds' && (
        <div className="space-y-6">
          {/* DS Sub-tab Switcher + Reset Playground */}
          <div className="bg-white rounded-2xl border border-[#E2E8F0] p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              {DS_TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setDsTab(t.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                    dsTab === t.id
                      ? 'bg-[#EAE4F8] text-[#172B4D]'
                      : 'text-slate-600 hover:bg-[#F0EDF8]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleResetPlayground}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs font-semibold text-[#172B4D] hover:bg-[#F0EDF8] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Playground to Live Queue</span>
            </button>
          </div>

          {resetNotice && (
            <div className="px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>{resetNotice}</span>
            </div>
          )}

          {/* Main Visualizer + Big-O Card */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section className="lg:col-span-8 bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-5">
              {/* ARRAY */}
              {dsTab === 'array' && (
                <>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <input
                      type="text"
                      value={arrInput}
                      onChange={(e) => setArrInput(e.target.value)}
                      placeholder="Token (Q107)"
                      className="w-32 px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs font-mono-tabular text-[#172B4D]"
                    />
                    <input
                      type="number"
                      value={arrIndex}
                      onChange={(e) => setArrIndex(e.target.value)}
                      placeholder="Index"
                      className="w-20 px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs font-mono-tabular text-[#172B4D]"
                    />
                    <button
                      type="button"
                      onClick={handleArrInsert}
                      className="px-3.5 py-2 rounded-xl bg-[#172B4D] text-white text-xs font-semibold hover:bg-[#1E3A63] cursor-pointer"
                    >
                      Insert
                    </button>
                    <button
                      type="button"
                      onClick={handleArrDelete}
                      className="px-3.5 py-2 rounded-xl bg-[#EAE4F8] text-[#172B4D] text-xs font-semibold hover:bg-[#172B4D] hover:text-white cursor-pointer"
                    >
                      Delete
                    </button>
                    <button
                      type="button"
                      onClick={handleArrSearch}
                      className="px-3.5 py-2 rounded-xl border border-[#E2E8F0] text-xs font-semibold text-[#172B4D] hover:bg-[#F0EDF8] cursor-pointer"
                    >
                      Search
                    </button>
                    <button
                      type="button"
                      onClick={handleArrUpdate}
                      className="px-3.5 py-2 rounded-xl border border-[#E2E8F0] text-xs font-semibold text-[#172B4D] hover:bg-[#F0EDF8] cursor-pointer"
                    >
                      Update
                    </button>
                    <button
                      type="button"
                      onClick={handleArrTraverse}
                      className="px-3.5 py-2 rounded-xl border border-[#E2E8F0] text-xs font-semibold text-[#172B4D] hover:bg-[#F0EDF8] cursor-pointer"
                    >
                      Traverse
                    </button>
                  </div>

                  <div className="p-5 rounded-xl bg-[#F7F8FC] border border-[#E2E8F0] flex flex-wrap gap-3">
                    {arrayItems.map((tok, idx) => (
                      <div
                        key={`${tok}-${idx}`}
                        className={`px-3.5 py-2.5 rounded-xl border text-center min-w-[76px] transition-colors ${
                          arrHighlight === idx
                            ? 'bg-[#172B4D] text-white border-[#172B4D]'
                            : 'bg-white text-[#172B4D] border-[#E2E8F0]'
                        }`}
                      >
                        <div
                          className={`text-[10px] font-mono-tabular ${
                            arrHighlight === idx
                              ? 'text-slate-300'
                              : 'text-slate-400'
                          }`}
                        >
                          [{idx}]
                        </div>
                        <div className="text-sm font-mono-tabular font-bold mt-0.5">
                          {tok}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="px-3.5 py-2.5 rounded-xl bg-[#F7F8FC] border border-[#E2E8F0] text-xs font-mono-tabular text-[#172B4D]">
                    {arrLog}
                  </div>
                </>
              )}

              {/* LINKED LIST */}
              {dsTab === 'linked-list' && (
                <>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {wings.map((w) => (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => {
                          setLlWingId(w.id);
                          setLlHighlight(null);
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                          llWingId === w.id
                            ? 'bg-[#172B4D] text-white'
                            : 'bg-[#F7F8FC] text-[#172B4D] border border-[#E2E8F0]'
                        }`}
                      >
                        {w.code}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <input
                      type="text"
                      value={llInput}
                      onChange={(e) => setLlInput(e.target.value)}
                      placeholder="Token (Q108)"
                      className="w-28 px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs font-mono-tabular text-[#172B4D]"
                    />
                    <input
                      type="number"
                      value={llPos}
                      onChange={(e) => setLlPos(e.target.value)}
                      placeholder="Pos"
                      className="w-16 px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs font-mono-tabular text-[#172B4D]"
                    />
                    <button
                      type="button"
                      onClick={handleLlInsertHead}
                      className="px-3 py-2 rounded-xl bg-[#172B4D] text-white text-xs font-semibold hover:bg-[#1E3A63] cursor-pointer"
                    >
                      Insert Head
                    </button>
                    <button
                      type="button"
                      onClick={handleLlInsertTail}
                      className="px-3 py-2 rounded-xl bg-[#172B4D] text-white text-xs font-semibold hover:bg-[#1E3A63] cursor-pointer"
                    >
                      Insert Tail
                    </button>
                    <button
                      type="button"
                      onClick={handleLlInsertPos}
                      className="px-3 py-2 rounded-xl bg-[#EAE4F8] text-[#172B4D] text-xs font-semibold cursor-pointer"
                    >
                      Insert at Pos
                    </button>
                    <button
                      type="button"
                      onClick={handleLlDelete}
                      className="px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs font-semibold text-[#172B4D] hover:bg-[#F0EDF8] cursor-pointer"
                    >
                      Delete
                    </button>
                    <button
                      type="button"
                      onClick={handleLlSearch}
                      className="px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs font-semibold text-[#172B4D] hover:bg-[#F0EDF8] cursor-pointer"
                    >
                      Search
                    </button>
                  </div>

                  <div className="p-5 rounded-xl bg-[#F7F8FC] border border-[#E2E8F0] flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-[#EAE4F8] text-[#172B4D] text-xs font-mono-tabular font-bold">
                      HEAD
                    </span>
                    <ArrowRight className="w-4 h-4 text-slate-400" />
                    {currentLl.map((tok, idx) => (
                      <React.Fragment key={`${tok}-${idx}`}>
                        <div
                          className={`px-3.5 py-2 rounded-xl border text-xs font-mono-tabular font-bold ${
                            llHighlight === idx
                              ? 'bg-[#172B4D] text-white border-[#172B4D]'
                              : 'bg-white text-[#172B4D] border-[#E2E8F0]'
                          }`}
                        >
                          [{tok}]
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-400" />
                      </React.Fragment>
                    ))}
                    <span className="px-2.5 py-1 rounded-lg bg-slate-200 text-slate-700 text-xs font-mono-tabular font-bold">
                      NULL
                    </span>
                  </div>

                  <div className="px-3.5 py-2.5 rounded-xl bg-[#F7F8FC] border border-[#E2E8F0] text-xs font-mono-tabular text-[#172B4D]">
                    {llLog}
                  </div>
                </>
              )}

              {/* PRIORITY QUEUE (MIN-HEAP) */}
              {dsTab === 'priority-queue' && (
                <>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <input
                      type="text"
                      value={pqToken}
                      onChange={(e) => setPqToken(e.target.value)}
                      placeholder="Token (Q109)"
                      className="w-28 px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs font-mono-tabular text-[#172B4D]"
                    />
                    <select
                      value={pqPriority}
                      onChange={(e) => setPqPriority(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-[#E2E8F0] bg-white text-xs font-semibold text-[#172B4D]"
                    >
                      <option value="URGENT">URGENT (1)</option>
                      <option value="APPOINTMENT">APPOINTMENT (2)</option>
                      <option value="STANDARD">STANDARD (3)</option>
                    </select>
                    <button
                      type="button"
                      onClick={handlePqEnqueue}
                      className="px-3.5 py-2 rounded-xl bg-[#172B4D] text-white text-xs font-semibold hover:bg-[#1E3A63] cursor-pointer"
                    >
                      Enqueue
                    </button>
                    <button
                      type="button"
                      onClick={handlePqDequeueMin}
                      className="px-3.5 py-2 rounded-xl bg-[#EAE4F8] text-[#172B4D] text-xs font-semibold cursor-pointer"
                    >
                      Dequeue Min
                    </button>
                    <button
                      type="button"
                      onClick={handlePqPeek}
                      className="px-3.5 py-2 rounded-xl border border-[#E2E8F0] text-xs font-semibold text-[#172B4D] hover:bg-[#F0EDF8] cursor-pointer"
                    >
                      Peek
                    </button>
                    <button
                      type="button"
                      onClick={handlePqUpdatePriority}
                      className="px-3.5 py-2 rounded-xl border border-[#E2E8F0] text-xs font-semibold text-[#172B4D] hover:bg-[#F0EDF8] cursor-pointer"
                    >
                      Update Priority
                    </button>
                  </div>

                  {/* Min-Heap Array & Level View */}
                  <div className="p-5 rounded-xl bg-[#F7F8FC] border border-[#E2E8F0] space-y-3">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Min-Heap Array Representation (Index 0 = Highest Priority)
                    </div>
                    <div className="flex flex-wrap gap-2.5">
                      {heapItems.map((item, idx) => (
                        <div
                          key={item.token}
                          className={`p-3 rounded-xl border min-w-[115px] ${
                            idx === 0
                              ? 'bg-[#172B4D] text-white border-[#172B4D]'
                              : 'bg-white text-[#172B4D] border-[#E2E8F0]'
                          }`}
                        >
                          <div className="flex items-center justify-between text-[10px] font-mono-tabular opacity-75">
                            <span>[{idx}]</span>
                            <span>{item.arrivalTime}</span>
                          </div>
                          <div className="text-sm font-mono-tabular font-bold mt-1">
                            {item.token}
                          </div>
                          <div className="text-[10px] font-mono-tabular mt-0.5">
                            {item.priority}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="px-3.5 py-2.5 rounded-xl bg-[#F7F8FC] border border-[#E2E8F0] text-xs font-mono-tabular text-[#172B4D]">
                    {pqLog}
                  </div>
                </>
              )}

              {/* BINARY SEARCH TREE */}
              {dsTab === 'bst' && (
                <>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <input
                      type="number"
                      value={bstInput}
                      onChange={(e) => setBstInput(e.target.value)}
                      placeholder="107"
                      className="w-28 px-3 py-2 rounded-xl border border-[#E2E8F0] text-xs font-mono-tabular text-[#172B4D]"
                    />
                    <button
                      type="button"
                      onClick={handleBstInsert}
                      className="px-3.5 py-2 rounded-xl bg-[#172B4D] text-white text-xs font-semibold hover:bg-[#1E3A63] cursor-pointer"
                    >
                      Insert
                    </button>
                    <button
                      type="button"
                      onClick={handleBstSearch}
                      className="px-3.5 py-2 rounded-xl bg-[#EAE4F8] text-[#172B4D] text-xs font-semibold cursor-pointer"
                    >
                      Search
                    </button>
                    <button
                      type="button"
                      onClick={handleBstDelete}
                      className="px-3.5 py-2 rounded-xl border border-[#E2E8F0] text-xs font-semibold text-[#172B4D] hover:bg-[#F0EDF8] cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>

                  <div className="rounded-xl bg-[#F7F8FC] border border-[#E2E8F0] overflow-hidden">
                    <svg viewBox="0 0 640 270" className="w-full h-[250px]">
                      {bstLayout.edges.map((e, idx) => (
                        <line
                          key={idx}
                          x1={e.x1}
                          y1={e.y1}
                          x2={e.x2}
                          y2={e.y2}
                          stroke="#CBD5E1"
                          strokeWidth="2"
                        />
                      ))}
                      {bstLayout.nodes.map((n) => {
                        const isHighlighted = bstSearchPath.includes(n.val);
                        return (
                          <g key={n.val} transform={`translate(${n.x}, ${n.y})`}>
                            <circle
                              r={20}
                              fill={isHighlighted ? '#172B4D' : '#FFFFFF'}
                              stroke={isHighlighted ? '#172B4D' : '#94A3B8'}
                              strokeWidth="2"
                            />
                            <text
                              textAnchor="middle"
                              dy="4"
                              className="font-mono-tabular"
                              fontSize="11.5"
                              fontWeight="700"
                              fill={isHighlighted ? '#FFFFFF' : '#172B4D'}
                            >
                              {n.val}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>

                  {/* Live Traversals */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    {[
                      { label: 'Inorder', list: bstTraversals.inorder },
                      { label: 'Preorder', list: bstTraversals.preorder },
                      { label: 'Postorder', list: bstTraversals.postorder },
                    ].map((tr) => (
                      <div
                        key={tr.label}
                        className="p-3 rounded-xl bg-[#F7F8FC] border border-[#E2E8F0]"
                      >
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          {tr.label}
                        </div>
                        <div className="mt-1 text-xs font-mono-tabular font-semibold text-[#172B4D]">
                          {tr.list.join(', ') || 'Empty'}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="px-3.5 py-2.5 rounded-xl bg-[#F7F8FC] border border-[#E2E8F0] text-xs font-mono-tabular text-[#172B4D]">
                    {bstLog}
                  </div>
                </>
              )}
            </section>

            {/* Big-O Complexity Card */}
            <aside className="lg:col-span-4 bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-4">
              <div>
                <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Complexity Reference
                </div>
                <h2 className="text-base font-semibold tracking-tight text-[#172B4D] mt-0.5">
                  Time Complexity (Big-O)
                </h2>
              </div>

              <div className="space-y-2.5">
                {(BIG_O_META[dsTab] || []).map((row) => (
                  <div
                    key={row.op}
                    className="p-3 rounded-xl bg-[#F7F8FC] border border-[#E2E8F0] flex items-center justify-between gap-3"
                  >
                    <span className="text-xs font-medium text-[#172B4D]">
                      {row.op}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-[#EAE4F8] text-[#172B4D] text-xs font-mono-tabular font-bold shrink-0">
                      {row.time}
                    </span>
                  </div>
                ))}
              </div>
            </aside>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: WINGS & SERVICES MANAGEMENT */}
      {workspaceTab === 'admin' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Wing Open/Close Controls */}
          <section className="lg:col-span-6 bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-4">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-[#172B4D]">
                Wing Operational Controls
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Closing a wing auto-reroutes BOOKED &amp; VERIFIED tokens to the
                best open wing and blocks its graph edges
              </p>
            </div>

            {rerouteNotice && (
              <div className="px-3.5 py-2.5 rounded-xl bg-[#EAE4F8] border border-[#D7CCF2] text-xs font-semibold text-[#172B4D] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{rerouteNotice}</span>
              </div>
            )}

            <div className="space-y-3">
              {(() => {
                const openWingsCount = wings.filter(
                  (w) => w.status !== 'CLOSED'
                ).length;
                return wings.map((wing) => {
                  const isClosed = wing.status === 'CLOSED';
                  const disableClose = !isClosed && openWingsCount <= 1;
                  return (
                    <div
                      key={wing.id}
                      className="p-4 rounded-xl border border-[#E2E8F0] bg-[#F7F8FC]/60 flex items-center justify-between gap-4"
                    >
                      <div>
                        <div className="text-sm font-semibold text-[#172B4D]">
                          {wing.name}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {wing.floor} · Queue:{' '}
                          <span className="font-mono-tabular font-semibold">
                            {wing.activeQueue}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={disableClose}
                        title={
                          disableClose
                            ? 'Cannot close the last remaining open wing'
                            : undefined
                        }
                        onClick={() => onToggleWingStatus(wing.id)}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors shrink-0 ${
                          disableClose
                            ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                            : isClosed
                            ? 'bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer'
                            : 'bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-600 hover:text-white cursor-pointer'
                        }`}
                      >
                        <Power className="w-3.5 h-3.5" />
                        <span>
                          {isClosed
                            ? 'Re-Open Wing'
                            : disableClose
                            ? 'Last Open Wing'
                            : 'Close Wing'}
                        </span>
                      </button>
                    </div>
                  );
                });
              })()}
            </div>
          </section>

          {/* Diagnostic Service Durations */}
          <section className="lg:col-span-6 bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-4">
            <div>
              <h2 className="text-lg font-semibold tracking-tight text-[#172B4D]">
                Diagnostic Service Durations
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Adjust expected test turnaround times (minutes)
              </p>
            </div>

            <div className="space-y-3">
              {services.map((srv) => (
                <div
                  key={srv.id}
                  className="p-3.5 rounded-xl border border-[#E2E8F0] bg-[#F7F8FC]/60 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#172B4D] truncate">
                      {srv.name}
                    </div>
                    <div className="text-xs text-slate-500 truncate">
                      {srv.prepNote}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateServiceDuration(
                          srv.id,
                          Math.max(3, srv.avgMinutes - 1)
                        )
                      }
                      className="w-7 h-7 rounded-lg border border-[#E2E8F0] bg-white text-sm font-bold text-[#172B4D] hover:bg-[#F0EDF8] cursor-pointer"
                    >
                      -
                    </button>
                    <span className="w-12 text-center text-xs font-mono-tabular font-bold text-[#172B4D]">
                      {srv.avgMinutes}m
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateServiceDuration(srv.id, srv.avgMinutes + 1)
                      }
                      className="w-7 h-7 rounded-lg border border-[#E2E8F0] bg-white text-sm font-bold text-[#172B4D] hover:bg-[#F0EDF8] cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* SUB-TAB 3: REPORTS & ANALYTICS */}
      {workspaceTab === 'reports' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Total Bookings
              </div>
              <div className="mt-2 text-3xl font-bold font-mono-tabular text-[#172B4D]">
                {totalTickets}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Active Tokens
              </div>
              <div className="mt-2 text-3xl font-bold font-mono-tabular text-[#172B4D]">
                {activeCount}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-[#E2E8F0] p-6">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Completed Tokens
              </div>
              <div className="mt-2 text-3xl font-bold font-mono-tabular text-emerald-700">
                {completedCount}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Priority Breakdown */}
            <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-4">
              <h2 className="text-base font-semibold tracking-tight text-[#172B4D]">
                Priority Tier Breakdown
              </h2>
              <div className="space-y-3">
                {Object.entries(priorityCounts).map(([tier, count]) => {
                  const pct = totalTickets
                    ? Math.round((count / totalTickets) * 100)
                    : 0;
                  return (
                    <div key={tier} className="space-y-1">
                      <div className="flex justify-between text-xs font-mono-tabular">
                        <span className="font-semibold text-[#172B4D]">
                          {tier}
                        </span>
                        <span className="text-slate-500">
                          {count} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-[#F7F8FC] overflow-hidden border border-[#E2E8F0]">
                        <div
                          className="h-full bg-[#172B4D] rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Wing Utilization */}
            <section className="bg-white rounded-2xl border border-[#E2E8F0] p-6 space-y-4">
              <h2 className="text-base font-semibold tracking-tight text-[#172B4D]">
                Wing Utilization
              </h2>
              <div className="space-y-3">
                {wings.map((wing) => {
                  const wingCount = tickets.filter(
                    (t) => t.wingId === wing.id
                  ).length;
                  const pct = totalTickets
                    ? Math.round((wingCount / totalTickets) * 100)
                    : 0;
                  return (
                    <div key={wing.id} className="space-y-1">
                      <div className="flex justify-between text-xs font-mono-tabular">
                        <span className="font-semibold text-[#172B4D]">
                          {wing.name}
                        </span>
                        <span className="text-slate-500">
                          {wingCount} tokens ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-[#F7F8FC] overflow-hidden border border-[#E2E8F0]">
                        <div
                          className="h-full bg-[#6D28D9]/70 rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
