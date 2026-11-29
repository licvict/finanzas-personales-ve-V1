import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import BottomNav from './components/BottomNav';
import HomeView from './components/HomeView';
import BudgetView from './components/BudgetView';
import RegisterView from './components/RegisterView';
import CashFlowView from './components/CashFlowView';
import DashboardView from './components/DashboardView';
import { INITIAL_ACCOUNTS, createEmptyMonthData } from './types/finance';
import { evaluateBudget, roundMoney, toBS, toUSD } from './utils/mathEngine';

const STORAGE_KEY = 'finanzas_4b_ve_v1';

const createYearMonths = (templateItems = []) =>
  Array.from({ length: 12 }, () => createEmptyMonthData(templateItems));

export default function App() {
  const [state, setState] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
    return {
      bcvRate: 54.80,
      frequency: 'quincenal',
      activeYear: 2026,
      activeMonth: 0, // Enero
      accounts: INITIAL_ACCOUNTS,
      years: {
        2026: {
          closed: false,
          annualReport: null,
          months: createYearMonths(),
        },
      },
    };
  });

  const [currentView, setCurrentView] = useState('home');

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state]);

  const currentYearObj = state.years[state.activeYear];
  const currentMonthObj = currentYearObj.months[state.activeMonth];
  const isYearClosed = currentYearObj.closed;

  const updateCurrentMonth = (updater) => {
    setState((prev) => {
      const yearData = prev.years[prev.activeYear];
      const updatedMonths = yearData.months.map((m, idx) =>
        idx === prev.activeMonth ? updater(m) : m
      );
      return {
        ...prev,
        years: {
          ...prev.years,
          [prev.activeYear]: { ...yearData, months: updatedMonths },
        },
      };
    });
  };

  // Conciliación de saldo en cuenta bancaria según moneda nativa de la cuenta
  const adjustBankBalance = (accountsList, tx, direction /* -1 descontar, +1 revertir */) => {
    return accountsList.map((acc) => {
      if (acc.id !== tx.accountId) return acc;
      const deltaInAccountCurrency =
        acc.currency === tx.currency
          ? tx.totalDebitNative
          : acc.currency === 'BS'
          ? toBS(tx.totalDebitUSD, 'USD', state.bcvRate)
          : toUSD(tx.totalDebitNative, 'BS', state.bcvRate);

      return {
        ...acc,
        balance: roundMoney(acc.balance + direction * deltaInAccountCurrency),
      };
    });
  };

  const handleAddTransaction = (tx) => {
    setState((prev) => {
      const yearData = prev.years[prev.activeYear];
      const updatedMonths = yearData.months.map((m, idx) =>
        idx === prev.activeMonth ? { ...m, transactions: [tx, ...m.transactions] } : m
      );
      return {
        ...prev,
        accounts: adjustBankBalance(prev.accounts, tx, -1),
        years: {
          ...prev.years,
          [prev.activeYear]: { ...yearData, months: updatedMonths },
        },
      };
    });
  };

  const handleUpdateTransaction = (oldTx, newTx) => {
    setState((prev) => {
      // 1. Revierte saldo anterior, 2. Aplica saldo nuevo
      const revertedAccounts = adjustBankBalance(prev.accounts, oldTx, +1);
      const reconciledAccounts = adjustBankBalance(revertedAccounts, newTx, -1);

      const yearData = prev.years[prev.activeYear];
      const updatedMonths = yearData.months.map((m, idx) =>
        idx === prev.activeMonth
          ? {
              ...m,
              transactions: m.transactions.map((t) => (t.id === oldTx.id ? newTx : t)),
            }
          : m
      );

      return {
        ...prev,
        accounts: reconciledAccounts,
        years: {
          ...prev.years,
          [prev.activeYear]: { ...yearData, months: updatedMonths },
        },
      };
    });
  };

  const handleDeleteTransaction = (tx) => {
    setState((prev) => {
      const yearData = prev.years[prev.activeYear];
      const updatedMonths = yearData.months.map((m, idx) =>
        idx === prev.activeMonth
          ? { ...m, transactions: m.transactions.filter((t) => t.id !== tx.id) }
          : m
      );
      return {
        ...prev,
        accounts: adjustBankBalance(prev.accounts, tx, +1),
        years: {
          ...prev.years,
          [prev.activeYear]: { ...yearData, months: updatedMonths },
        },
      };
    });
  };

  // Totales acumulados de los 12 meses del año seleccionado
  const annualTotals = currentYearObj.months.reduce(
    (acc, m) => {
      acc.totalIncomeUSD = roundMoney(acc.totalIncomeUSD + m.incomeUSD);
      m.transactions.forEach((tx) => {
        acc.totalSpentUSD = roundMoney(acc.totalSpentUSD + tx.totalDebitUSD);
        if (tx.block === 'deudas') acc.debtPaidUSD = roundMoney(acc.debtPaidUSD + tx.amountUSD);
        if (tx.block === 'ahorros') acc.savedUSD = roundMoney(acc.savedUSD + tx.amountUSD);
      });
      return acc;
    },
    { totalIncomeUSD: 0, totalSpentUSD: 0, debtPaidUSD: 0, savedUSD: 0 }
  );

  // Cierre de año e inicialización del siguiente desde cero conservando saldos en bancos
  const handleCloseYear = (copyBudgetStructure) => {
    const nextYear = state.activeYear + 1;
    const template = copyBudgetStructure ? currentMonthObj.budgetItems : [];

    setState((prev) => ({
      ...prev,
      activeYear: nextYear,
      activeMonth: 0,
      years: {
        ...prev.years,
        [prev.activeYear]: {
          ...prev.years[prev.activeYear],
          closed: true,
          annualReport: annualTotals,
        },
        [nextYear]: {
          closed: false,
          annualReport: null,
          months: createYearMonths(template),
        },
      },
    }));
  };

  const monthEvaluation = evaluateBudget(
    currentMonthObj.budgetItems,
    state.frequency,
    currentMonthObj.incomeUSD
  );

  return (
    <div className="min-h-screen bg-slate-900 flex justify-center">
      {/* Contenedor Mobile-First Vertical */}
      <div className="w-full max-w-md min-h-screen bg-slate-50 flex flex-col shadow-2xl relative">
        <Header bcvRate="{state.bcvRate}" onUpdateRate="{(rate)"> setState((prev) => ({ ...prev, bcvRate: rate }))}
          activeYear={state.activeYear}
          availableYears={Object.keys(state.years).map(Number)}
          onSelectYear={(yr) => setState((prev) => ({ ...prev, activeYear: yr }))}
          activeMonth={state.activeMonth}
          onSelectMonth={(mIdx) => setState((prev) => ({ ...prev, activeMonth: mIdx }))}
          isYearClosed={isYearClosed}
          onGoHome={() => setCurrentView('home')}
        />

        <main className="flex-1 overflow-y-auto pb-4">
          {currentView === 'home' && (
            <HomeView activeMonth="{state.activeMonth}" activeYear="{state.activeYear}" annualReport="{currentYearObj.annualReport}" bcvRate="{state.bcvRate}" currentMonthObj.incomeUSD, incomeUSD: isYearClosed="{isYearClosed}" monthEvaluation.totalBudgetedUSD, monthSummary="{{" onCloseYear="{handleCloseYear}" onNavigate="{setCurrentView}" totalBudgetedUSD: }}/>
          )}

          {currentView === 'budget' && (
            <BudgetView frequency="{state.frequency}" onChangeFrequency="{(freq)"> setState((prev) => ({ ...prev, frequency: freq }))}
              budgetItems={currentMonthObj.budgetItems}
              incomeUSD={currentMonthObj.incomeUSD}
              bcvRate={state.bcvRate}
              isReadOnly={isYearClosed}
              onAddBudgetItem={(item) =>
                updateCurrentMonth((m) => ({ ...m, budgetItems: [item, ...m.budgetItems] }))
              }
              onUpdateBudgetItem={(id, patch) =>
                updateCurrentMonth((m) => ({
                  ...m,
                  budgetItems: m.budgetItems.map((i) => (i.id === id ? { ...i, ...patch } : i)),
                }))
              }
              onDeleteBudgetItem={(id) =>
                updateCurrentMonth((m) => ({
                  ...m,
                  budgetItems: m.budgetItems.filter((i) => i.id !== id),
                }))
              }
            />
          )}

          {currentView === 'register' && (
            <RegisterView incomeUSD="{currentMonthObj.incomeUSD}" onUpdateIncome="{(val)"> updateCurrentMonth((m) => ({ ...m, incomeUSD: val }))}
              budgetItems={currentMonthObj.budgetItems}
              frequency={state.frequency}
              transactions={currentMonthObj.transactions}
              accounts={state.accounts}
              bcvRate={state.bcvRate}
              isReadOnly={isYearClosed}
              onAddTransaction={handleAddTransaction}
              onUpdateTransaction={handleUpdateTransaction}
              onDeleteTransaction={handleDeleteTransaction}
            />
          )}

          {currentView === 'cashflow' && (
            <CashFlowView accounts="{state.accounts}" bcvRate="{state.bcvRate}" onAddAccount="{(acc)">
                setState((prev) => ({ ...prev, accounts: [...prev.accounts, acc] }))
              }
              onUpdateBalance={(id, newBal) =>
                setState((prev) => ({
                  ...prev,
                  accounts: prev.accounts.map((a) => (a.id === id ? { ...a, balance: newBal } : a)),
                }))
              }
            />
          )}

          {currentView === 'dashboard' && (
            <DashboardView accounts="{state.accounts}" annualTotals="{annualTotals}" bcvRate="{state.bcvRate}" budgetItems="{currentMonthObj.budgetItems}" frequency="{state.frequency}" incomeUSD="{currentMonthObj.incomeUSD}" transactions="{currentMonthObj.transactions}"/>
          )}
        </main>

        <BottomNav currentView="{currentView}" onNavigate="{setCurrentView}"/>
      </div>
    </div>
  );
}
