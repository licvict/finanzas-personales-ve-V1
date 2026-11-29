import React, { useState } from 'react';
import { Landmark, Plus, Edit2, Check } from 'lucide-react';
import { formatUSD, formatBS, toUSD, roundMoney } from '../utils/mathEngine';

export default function CashFlowView({ accounts, bcvRate, onAddAccount, onUpdateBalance }) {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [currency, setCurrency] = useState('BS');
  const [balance, setBalance] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [tempBalance, setTempBalance] = useState('');

  const totalConsolidatedUSD = roundMoney(
    accounts.reduce((acc, item) => acc + toUSD(item.balance, item.currency, bcvRate), 0)
  );

  const handleCreate = (e) => {
    e.preventDefault();
    const val = parseFloat(balance) || 0;
    if (!name.trim()) return;
    onAddAccount({
      id: `acc_${Date.now()}`,
      name: name.trim(),
      code: code.trim() || currency,
      currency,
      balance: roundMoney(val),
    });
    setName('');
    setCode('');
    setBalance('');
  };

  const saveBalance = (id) => {
    const val = parseFloat(tempBalance);
    if (!isNaN(val)) {
      onUpdateBalance(id, roundMoney(val));
    }
    setEditingId(null);
  };

  return (
    <div className="p-4 space-y-4">
      {/* Consolidado Total en Bancos */}
      <div className="bg-slate-900 text-white p-4 rounded-2xl">
        <p className="text-xs text-slate-400 uppercase font-semibold">Liquidez Total Consolidada</p>
        <p className="text-2xl font-extrabold text-emerald-400 mt-1">{formatUSD(totalConsolidatedUSD)}</p>
        <p className="text-xs text-slate-300 mt-0.5">{formatBS(totalConsolidatedUSD * bcvRate)}</p>
      </div>

      {/* Lista de Bancos y Monederos */}
      <div className="space-y-2.5">
        {accounts.map((acc) => {
          const isBS = acc.currency === 'BS';
          const converted = isBS ? formatUSD(acc.balance / bcvRate) : formatBS(acc.balance * bcvRate);

          return (
            <div key={acc.id} className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-slate-100 text-slate-700">
                  <Landmark className="w-5 h-5"/>
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-xs font-bold text-slate-900">{acc.name}</h3>
                    <span className="text-[10px] font-mono bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded">
                      {acc.code}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">Equiv: {converted}</p>
                </div>
              </div>

              <div className="text-right">
                {editingId === acc.id ? (
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      step="0.01"
                      value={tempBalance}
                      onChange={(e) => setTempBalance(e.target.value)}
                      className="w-24 bg-slate-50 border border-emerald-500 rounded-lg px-2 py-1 text-xs font-bold"
                      autoFocus
                    />
                    <button onClick={() => saveBalance(acc.id)} className="p-1 bg-emerald-600 text-white rounded-lg">
                      <Check className="w-3.5 h-3.5"/>
                    </button>
                  </div>
                ) : (
                  <>
                    <p className="text-sm font-extrabold text-slate-900">
                      {isBS ? formatBS(acc.balance) : formatUSD(acc.balance)}
                    </p>
                    <button
                      onClick={() => {
                        setEditingId(acc.id);
                        setTempBalance(acc.balance.toString());
                      }}
                      className="inline-flex items-center gap-1 text-[10px] text-slate-400 hover:text-emerald-600 mt-0.5"
                    >
                      <Edit2 className="w-3 h-3"/> Ajustar saldo
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Agregar Nuevo Banco o Monedero */}
      <form onSubmit={handleCreate} className="bg-white p-3.5 rounded-2xl border border-slate-200 space-y-2.5">
        <p className="text-xs font-bold text-slate-800">Agregar Cuenta / Monedero</p>
        <div className="grid grid-cols-3 gap-2">
          <input
            type="text"
            placeholder="Banco (ej. Mercantil)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="col-span-2 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs"
          />
          <input
            type="text"
            placeholder="Cód (0105)"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs"
          />
        </div>
        <div className="flex gap-2">
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
            className="bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs font-bold"
          >
            <option value="BS">Bolívares (Bs.)</option>
            <option value="USD">Dólares ($)</option>
          </select>
          <input
            type="number"
            step="0.01"
            placeholder="Saldo inicial"
            value={balance}
            onChange={(e) => setBalance(e.target.value)}
            className="flex-1 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs"
          />
          <button type="submit" className="bg-slate-900 text-white px-3.5 py-2 rounded-xl text-xs font-bold">
            <Plus className="w-4 h-4"/>
          </button>
        </div>
      </form>
    </div>
  );
}
