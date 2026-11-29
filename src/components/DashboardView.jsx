import React from 'react';
import { BLOCKS } from '../types/finance';
import { formatUSD, formatBS, toUSD, evaluateBudget, roundMoney } from '../utils/mathEngine';

export default function DashboardView({
  accounts,
  bcvRate,
  incomeUSD,
  budgetItems,
  frequency,
  transactions,
  annualTotals,
}) {
  const evaluation = evaluateBudget(budgetItems, frequency, incomeUSD);

  const totalBankUSD = roundMoney(
    accounts.reduce((sum, a) => sum + toUSD(a.balance, a.currency, bcvRate), 0)
  );

  const spentByBlock = { fijos: 0, variables: 0, deudas: 0, ahorros: 0 };
  transactions.forEach((tx) => {
    spentByBlock[tx.block] = roundMoney(spentByBlock[tx.block] + tx.totalDebitUSD);
  });

  // Compromisos fijos y deudas aún pendientes por ejecutar en el período
  const pendingFijos = Math.max(0, roundMoney(evaluation.capsUSD.fijos - spentByBlock.fijos));
  const pendingDeudas = Math.max(0, roundMoney(evaluation.capsUSD.deudas - spentByBlock.deudas));
  const realAvailableToSpendUSD = roundMoney(totalBankUSD - pendingFijos - pendingDeudas);

  // Totales de metas de deuda y ahorro configurados vs acumulados en el año
  const totalDebtGoalUSD = roundMoney(
    budgetItems
      .filter((i) => i.block === 'deudas')
      .reduce((sum, i) => sum + (i.totalGoalUSD || i.amountUSD), 0)
  );
  const totalSavingsGoalUSD = roundMoney(
    budgetItems
      .filter((i) => i.block === 'ahorros')
      .reduce((sum, i) => sum + (i.totalGoalUSD || i.amountUSD), 0)
  );

  const debtProgressPct = totalDebtGoalUSD > 0 ? Math.min(100, roundMoney((annualTotals.debtPaidUSD / totalDebtGoalUSD) * 100)) : 0;
  const savingsProgressPct = totalSavingsGoalUSD > 0 ? Math.min(100, roundMoney((annualTotals.savedUSD / totalSavingsGoalUSD) * 100)) : 0;

  return (
    <div className="p-4 space-y-4">
      {/* Disponible Real para Gastar */}
      <div className="bg-gradient-to-br from-emerald-600 to-teal-700 text-white p-4 rounded-2xl shadow-md">
        <p className="text-xs uppercase tracking-wider text-emerald-100 font-semibold">
          Disponible Real para Gastar
        </p>
        <p className="text-3xl font-extrabold mt-1">{formatUSD(realAvailableToSpendUSD)}</p>
        <p className="text-xs text-emerald-100 mt-0.5">{formatBS(realAvailableToSpendUSD * bcvRate)}</p>
        <p className="text-[11px] text-emerald-100/90 mt-2 pt-2 border-t border-white/20">
          Saldo en bancos ({formatUSD(totalBankUSD)}) menos fijos y cuotas de deuda pendientes ({formatUSD(pendingFijos + pendingDeudas)}).
        </p>
      </div>

      {/* Semáforo Presupuesto vs Real */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-3">
        <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
          Ejecución por Bloques (Mes Actual)
        </h3>
        {Object.values(BLOCKS).map((blk) => {
          const cap = evaluation.capsUSD[blk.id];
          const spent = spentByBlock[blk.id];
          const ratio = cap > 0 ? Math.min(100, (spent / cap) * 100) : 0;
          const exceeded = spent > cap && cap > 0;

          return (
            <div key={blk.id} className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="font-bold text-slate-700">{blk.name}</span>
                <span className={exceeded ? 'font-bold text-rose-600' : 'text-slate-600'}>
                  {formatUSD(spent)} / {formatUSD(cap)}
                </span>
              </div>
              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${exceeded ? 'bg-rose-600' : blk.barColor}`}
                  style={{ width: `${ratio}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Avance de Deudas Saldadas vs Meta Total */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-2">
        <div className="flex justify-between items-center">
          <h3 className="text-xs font-bold text-rose-700 uppercase">Deudas Saldadas (Acumulado Anual)</h3>
          <span className="text-xs font-extrabold text-rose-700">{debtProgressPct}%</span>
        </div>
        <div className="w-full h-3 bg-rose-100 rounded-full overflow-hidden">
          <div className="h-full bg-rose-600 rounded-full" style={{ width: `${debtProgressPct}%` }} />
        </div>
        <p className="text-xs text-slate-600">
          Amortizado: <strong>{formatUSD(annualTotals.debtPaidUSD)}</strong> de{' '}
          <strong>{formatUSD(totalDebtGoalUSD)}</strong>
        </p>
      </div>

      {/* Ahorro Acumulado vs Meta Total */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 space-y-2">
        <div className="flex justify-between items-center">
          <h3 className="text-xs font-bold text-emerald-700 uppercase">Ahorro Acumulado (Anual)</h3>
          <span className="text-xs font-extrabold text-emerald-700">{savingsProgressPct}%</span>
        </div>
        <div className="w-full h-3 bg-emerald-100 rounded-full overflow-hidden">
          <div className="h-full bg-emerald-600 rounded-full" style={{ width: `${savingsProgressPct}%` }} />
        </div>
        <p className="text-xs text-slate-600">
          Ahorrado: <strong>{formatUSD(annualTotals.savedUSD)}</strong> de{' '}
          <strong>{formatUSD(totalSavingsGoalUSD)}</strong>
        </p>
      </div>
    </div>
  );
}
