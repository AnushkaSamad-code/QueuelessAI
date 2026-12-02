import React from 'react';
import {
  ArrowRight,
  ClipboardCheck,
  Cpu,
  MonitorCheck,
} from 'lucide-react';

export default function OperationsDashboard({
  tickets,
  onNavigate,
}) {
  const bookedCount = tickets.filter((t) => t.status === 'BOOKED').length;
  const verifiedCount = tickets.filter((t) => t.status === 'VERIFIED').length;
  const inServiceCount = tickets.filter(
    (t) => t.status === 'IN_SERVICE' || t.status === 'CALLED'
  ).length;
  const completedCount = tickets.filter((t) => t.status === 'COMPLETED').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
          Admin Executive Overview
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-[#172B4D] mt-1">
          Operations Dashboard
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Live token throughput and quick console navigation
        </p>
      </div>

      {/* Executive Token Summary (4 KPI Cards) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
        {[
          { label: 'Pending Arrivals', value: bookedCount, sub: 'BOOKED' },
          { label: 'Active Queue', value: verifiedCount, sub: 'VERIFIED' },
          {
            label: 'At Counters',
            value: inServiceCount,
            sub: 'CALLED / IN_SERVICE',
          },
          { label: 'Completed Today', value: completedCount, sub: 'COMPLETED' },
        ].map((stat) => (
          <div
            key={stat.label}
            className="bg-white rounded-2xl border border-[#E2E8F0] p-4 md:p-6"
          >
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              {stat.label}
            </div>
            <div className="mt-2 text-3xl font-bold font-mono-tabular text-[#172B4D]">
              {stat.value}
            </div>
            <div className="mt-1 text-[11px] font-mono-tabular text-slate-500">
              {stat.sub}
            </div>
          </div>
        ))}
      </div>

      {/* Quick Navigation Cards (3 Console Cards) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
        {[
          {
            id: 'reception',
            title: 'Reception Desk',
            desc: 'Verify BOOKED arrivals, handle overdue no-shows, and escalate urgent cases.',
            icon: ClipboardCheck,
          },
          {
            id: 'wing-console',
            title: 'Wing Console',
            desc: 'Call next tokens and complete lab services across wings.',
            icon: MonitorCheck,
          },
          {
            id: 'ai-search',
            title: 'AI Search Lab',
            desc: 'Inspect BFS, UCS & A* search traces on the multi-branch lab graph.',
            icon: Cpu,
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              type="button"
              onClick={() => onNavigate(card.id)}
              className="bg-white rounded-2xl border border-[#E2E8F0] p-4 md:p-6 text-left hover:bg-[#F0EDF8]/60 hover:border-[#172B4D]/25 transition-colors cursor-pointer flex flex-col justify-between gap-4"
            >
              <div className="flex items-center justify-between w-full">
                <div className="w-10 h-10 rounded-xl bg-[#EAE4F8] text-[#172B4D] flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </div>
              <div>
                <div className="text-base font-semibold text-[#172B4D]">
                  {card.title}
                </div>
                <p className="text-xs text-slate-500 mt-1">{card.desc}</p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
