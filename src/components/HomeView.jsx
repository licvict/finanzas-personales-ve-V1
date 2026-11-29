import React, { useState } from 'react';
import { PieChart, Receipt, Wallet, LayoutDashboard, Archive, CheckCircle2 } from 'lucide-react';
import { MONTHS } from '../types/finance';
import { formatUSD, formatBS } from '../utils/mathEngine';

export default function HomeView({
  onNavigate,
  activeYear,
  activeMonth,
  bcvRate,
  monthSummary,
  isYearClosed,
  onCloseYear,
  annualReport,
}) {
  const [showCloseModal, setShowCloseModal] = useState(false);
  const [copyStructure, setCopyStructure] = useState(true);

  const cards = [
    {
      id: 'budget',
      title: 'Presupuesto',
      desc: '4 Bloques, cuotas y metas prorrateadas',
      icon: PieChart,
      accent: 'bg-blue-600 text-white',
    },
    {
      id: 'register',
      title: 'Registro',
      desc: 'Ingresos, gastos y comisiones VE',
      icon: Receipt,
      accent: 'bg-emerald-600 text-white',
    },
    {
      id: 'cashflow',
      title: 'Flujo de Caja',
      desc: 'Saldos reales en bancos y divisas',
      icon: Wallet,
      accent: 'bg-amber-500 text-white',
    },
    {
      id: 'dashboard',
      title: 'Dashboard',
      desc: 'Disponible real, deudas y ahorros',
      icon: LayoutDashboard,
      accent: 'bg-slate-800 text-white',
    },
  ];

  return (
    <div className="p-4 space-y-5">
      {/* Tarjeta de contexto del período */}
      <div className="bg-gradient-to-br from-slate-900 to-slate-800 text-white rounded-2xl p-4 shadow-md">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-xs text-slate-400 uppercase tracking-wider">Período Activo</p>
            <h1 className="text-xl font-bold mt-0.5">
              {MONTHS[activeMonth]} {activeYear}
            </h1>
          </div>
          <span className="text-xs bg-emerald-500/20 text-emerald-300 px-2.5 py-1 rounded-full font-semibold">
            1 $ = Bs. {bcvRate.toFixed(2)}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 mt-4 pt-3 border-t border-slate-700/70">
          <div>
            <p className="text-[11px] text-slate-400">Ingreso del Mes</p>
            <p className="text-base font-bold text-emerald-400">{formatUSD(monthSummary.incomeUSD)}</p>
            <p className="text-[11px] text-slate-400">{formatBS(monthSummary.incomeUSD * bcvRate)}</p>
          </div>
          <div>
            <p className="text-[11px] text-slate-400">Total Presupuestado</p>
            <p className="text-base font-bold text-white">{formatUSD(monthSummary.totalBudgetedUSD)}</p>
            <p className="text-[11px] text-slate-400">{formatBS(monthSummary.totalBudgetedUSD * bcvRate)}</p>
          </div>
        </div>
      </div>

      {/* Cuadrícula 2x2 de navegación principal */}
      <div className="grid grid-cols-2 gap-3">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <button
              key={c.id}
              onClick={() => onNavigate(c.id)}
              className="flex flex-col items-start text-left p-4 bg-white rounded-2xl border border-slate-200 shadow-sm hover:border-emerald-500 active:scale-[0.98] transition-all"
            >
              <div className={`p-2.5 rounded-xl ${c.accent} mb-3`}>
                <Icon className="w-5 h-5"/>
              </div>
              <h2 className="font-bold text-sm text-slate-900">{c.title}</h2>
              <p className="text-xs text-slate-500 mt-1 leading-snug">{c.desc}</p>
            </button>
          );
        })}
      </div>

      {/* Reporte Histórico si el año ya fue cerrado */}
      {isYearClosed && annualReport && (
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-2">
          <div className="flex items-center gap-2 text-amber-800 font-bold text-sm">
            <CheckCircle2 className="w-4 h-4"/>
            <span>Consolidado Histórico {activeYear} (Solo Consulta)</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs pt-1">
            <div className="bg-white p-2.5 rounded-xl border border-amber-100">
              <span className="text-slate-500 block">Ingresos Anuales</span>
              <strong className="text-slate-900 text-sm">{formatUSD(annualReport.totalIncomeUSD)}</strong>
            </div>
            <div className="bg-white p-2.5 rounded-xl border border-amber-100">
              <span className="text-slate-500 block">Ejecutado Anual</span>
              <strong className="text-slate-900 text-sm">{formatUSD(annualReport.totalSpentUSD)}</strong>
            </div>
            <div className="bg-white p-2.5 rounded-xl border border-amber-100">
              <span className="text-slate-500 block">Deudas Amortizadas</span>
              <strong className="text-rose-600 text-sm">{formatUSD(annualReport.debtPaidUSD)}</strong>
            </div>
            <div className="bg-white p-2.5 rounded-xl border border-amber-100">
              <span className="text-slate-500 block">Ahorro Consolidado</span>
              <strong className="text-emerald-600 text-sm">{formatUSD(annualReport.savedUSD)}</strong>
            </div>
          </div>
        </div>
      )}

      {/* Botón de Cierre Anual */}
      {!isYearClosed && (
        <div className="pt-2">
          <button
            onClick={() => setShowCloseModal(true)}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-bold hover:bg-slate-50"
          >
            <Archive className="w-4 h-4 text-slate-500"/>
            Cerrar Año {activeYear} e Iniciar {activeYear + 1}
          </button>
        </div>
      )}

      {/* Modal de Confirmación de Cierre Anual */}
      {showCloseModal && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-2xl p-5 space-y-4">
            <h3 className="font-bold text-base text-slate-900">Cerrar Ejercicio {activeYear}</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Se generará el resumen histórico consolidado de {activeYear} en modo lectura. El año{' '}
              <strong>{activeYear + 1}</strong> iniciará desde Enero en cero, conservando tus saldos reales en bancos.
            </p>

            <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={copyStructure}
                onChange={(e) => setCopyStructure(e.target.checked)}
                className="w-4 h-4 accent-emerald-600"
              />
              <span className="text-xs font-medium text-slate-800">
                Copiar estructura base de presupuesto al año {activeYear + 1}
              </span>
            </label>

            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setShowCloseModal(false)}
                className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold"
              >
                Cancelar
              </button>
              <button
                onClick={() => {
                  onCloseYear(copyStructure);
                  setShowCloseModal(false);
                }}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-bold"
              >
                Confirmar Cierre
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
