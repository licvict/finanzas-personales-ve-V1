import React from 'react';
import { PieChart, Receipt, Wallet, LayoutDashboard } from 'lucide-react';

const NAV_ITEMS = [
  { id: 'budget', label: 'Presupuesto', icon: PieChart },
  { id: 'register', label: 'Registro', icon: Receipt },
  { id: 'cashflow', label: 'Flujo Caja', icon: Wallet },
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
];

export default function BottomNav({ currentView, onNavigate }) {
  if (currentView === 'home') return null;

  // Muestra las otras 3 secciones diferentes a la vista actual
  const otherViews = NAV_ITEMS.filter((item) => item.id !== currentView);

  return (
    <nav className="sticky bottom-0 z-30 bg-white border-t border-slate-200 px-3 py-2 shadow-[0_-4px_12px_rgba(0,0,0,0.05)]">
      <div className="grid grid-cols-3 gap-2">
        {otherViews.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className="flex flex-col items-center justify-center py-1.5 px-2 rounded-xl bg-slate-100 hover:bg-emerald-50 active:scale-95 text-slate-700 hover:text-emerald-700 transition-all"
            >
              <Icon className="w-4 h-4 mb-0.5"/>
              <span className="text-[11px] font-semibold">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
