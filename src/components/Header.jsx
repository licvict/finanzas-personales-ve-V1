import React, { useState } from 'react';
import { RefreshCw, Edit3, Check, Lock } from 'lucide-react';
import { MONTHS } from '../types/finance';

export default function Header({
  bcvRate,
  onUpdateRate,
  activeYear,
  availableYears,
  onSelectYear,
  activeMonth,
  onSelectMonth,
  isYearClosed,
  onGoHome,
}) {
  const [editingRate, setEditingRate] = useState(false);
  const [tempRate, setTempRate] = useState(bcvRate.toString());
  const [syncing, setSyncing] = useState(false);

  const handleSyncBCV = () => {
    setSyncing(true);
    setTimeout(() => {
      // Simula ligera variación de consulta BCV; el usuario siempre puede fijarla manualmente
      const simulated = Number((bcvRate + 0.15).toFixed(2));
      onUpdateRate(simulated);
      setTempRate(simulated.toString());
      setSyncing(false);
    }, 500);
  };

  const handleSaveManualRate = (e) => {
    e.preventDefault();
    const parsed = parseFloat(tempRate.replace(',', '.'));
    if (parsed > 0) {
      onUpdateRate(Number(parsed.toFixed(2)));
    }
    setEditingRate(false);
  };

  return (
    <header className="sticky top-0 z-30 bg-slate-950 text-white shadow-md">
      {/* Fila 1: Marca, Selector de Año y Tasa BCV */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <button
            onClick={onGoHome}
            className="font-bold text-sm tracking-tight text-emerald-400 hover:text-emerald-300"
          >
            FINANZAS 4B
          </button>
          <select
            value={activeYear}
            onChange={(e) => onSelectYear(Number(e.target.value))}
            className="bg-slate-800 text-xs font-semibold text-white px-2 py-1 rounded-md border border-slate-700 focus:outline-none"
          >
            {availableYears.map((yr) => (
              <option key={yr} value={yr}>
                {yr}
              </option>
            ))}
          </select>
          {isYearClosed && (
            <span className="inline-flex items-center gap-1 text-[10px] bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded-full font-medium">
              <Lock className="w-2.5 h-2.5"/> Histórico
            </span>
          )}
        </div>

        {/* Control de Tasa BCV */}
        {editingRate ? (
          <form onSubmit={handleSaveManualRate} className="flex items-center gap-1">
            <span className="text-xs text-slate-400">Bs.</span>
            <input
              type="number"
              step="0.01"
              value={tempRate}
              onChange={(e) => setTempRate(e.target.value)}
              className="w-20 bg-slate-800 text-white text-xs font-bold px-2 py-1 rounded border border-emerald-500 focus:outline-none"
              autoFocus
            />
            <button type="submit" className="p-1 bg-emerald-600 rounded text-white">
              <Check className="w-3.5 h-3.5"/>
            </button>
          </form>
        ) : (
          <div className="flex items-center gap-1.5 bg-slate-900 border border-slate-800 px-2.5 py-1 rounded-lg">
            <span className="text-[11px] text-slate-400">BCV:</span>
            <span className="text-xs font-bold text-emerald-400">Bs. {bcvRate.toFixed(2)}</span>
            <button
              onClick={() => {
                setTempRate(bcvRate.toString());
                setEditingRate(true);
              }}
              title="Editar tasa manualmente"
              className="p-1 text-slate-400 hover:text-white"
            >
              <Edit3 className="w-3 h-3"/>
            </button>
            <button
              onClick={handleSyncBCV}
              title="Sincronizar tasa"
              className="p-1 text-emerald-400 hover:text-emerald-300"
            >
              <RefreshCw ${syncing ''}`} 'animate-spin' : ? className="{`w-3" h-3/>
            </button>
          </div>
        )}
      </div>

      {/* Fila 2: Cinta Mensual Ene - Dic */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar px-3 py-2 bg-slate-900/90">
        {MONTHS.map((m, idx) => {
          const active = idx === activeMonth;
          return (
            <button
              key={m}
              onClick={() => onSelectMonth(idx)}
              className={`shrink-0 px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                active
                  ? 'bg-emerald-500 text-slate-950 shadow-sm'
                  : 'bg-slate-800/80 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {m}
            </button>
          );
        })}
      </div>
    </header>
  );
}
