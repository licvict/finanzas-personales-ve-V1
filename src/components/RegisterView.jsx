import React, { useState } from 'react';
import { Plus, Edit2, Trash2, Check } from 'lucide-react';
import { BLOCKS, PAYMENT_METHODS } from '../types/finance';
import {
  formatUSD,
  formatBS,
  toUSD,
  calculateBankFee,
  evaluateBudget,
  roundMoney,
} from '../utils/mathEngine';

export default function RegisterView({
  incomeUSD,
  onUpdateIncome,
  budgetItems,
  frequency,
  transactions,
  accounts,
  bcvRate,
  isReadOnly,
  onAddTransaction,
  onUpdateTransaction,
  onDeleteTransaction,
}) {
  const [editingIncome, setEditingIncome] = useState(false);
  const [tempIncome, setTempIncome] = useState(incomeUSD.toString());

  const [selectedBlock, setSelectedBlock] = useState('variables');
  const [concept, setConcept] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('BS');
  const [accountId, setAccountId] = useState(accounts[0]?.id || '');
  const [paymentMethod, setPaymentMethod] = useState('pago_movil');

  const [editingTxId, setEditingTxId] = useState(null);
  const [txDraft, setTxDraft] = useState({});

  const evaluation = evaluateBudget(budgetItems, frequency, incomeUSD);

  // Ejecutado real por bloque (incluyendo comisiones en USD)
  const spentByBlockUSD = { fijos: 0, variables: 0, deudas: 0, ahorros: 0 };
  transactions.forEach((tx) => {
    spentByBlockUSD[tx.block] = roundMoney(spentByBlockUSD[tx.block] + tx.totalDebitUSD);
  });

  // Vista previa de comisión en vivo
  const numericAmount = parseFloat(amount) || 0;
  const feeCalc = calculateBankFee(numericAmount, paymentMethod);
  const previewDebitUSD = toUSD(feeCalc.totalDebit, currency, bcvRate);

  const handleSaveIncome = (e) => {
    e.preventDefault();
    const val = parseFloat(tempIncome);
    if (val >= 0) onUpdateIncome(roundMoney(val));
    setEditingIncome(false);
  };

  const handleAddTx = (e) => {
    e.preventDefault();
    if (isReadOnly || !concept.trim() || numericAmount <= 0 || !accountId) return;

    const amountUSD = toUSD(numericAmount, currency, bcvRate);
    const feeUSD = toUSD(feeCalc.fee, currency, bcvRate);
    const totalDebitUSD = roundMoney(amountUSD + feeUSD);

    onAddTransaction({
      id: `tx_${Date.now()}`,
      date: new Date().toLocaleDateString('es-VE'),
      block: selectedBlock,
      concept: concept.trim(),
      amountNative: roundMoney(numericAmount),
      feeNative: feeCalc.fee,
      totalDebitNative: feeCalc.totalDebit,
      currency,
      amountUSD,
      feeUSD,
      totalDebitUSD,
      accountId,
      paymentMethod,
    });

    setConcept('');
    setAmount('');
  };

  const startEditTx = (tx) => {
    if (isReadOnly) return;
    setEditingTxId(tx.id);
    setTxDraft({
      concept: tx.concept,
      amountNative: tx.amountNative,
      currency: tx.currency,
      accountId: tx.accountId,
      paymentMethod: tx.paymentMethod,
      block: tx.block,
    });
  };

  const saveEditTx = (oldTx) => {
    const num = parseFloat(txDraft.amountNative);
    if (!txDraft.concept.trim() || num <= 0) return;

    const newFeeCalc = calculateBankFee(num, txDraft.paymentMethod);
    const amountUSD = toUSD(num, txDraft.currency, bcvRate);
    const feeUSD = toUSD(newFeeCalc.fee, txDraft.currency, bcvRate);

    const updatedTx = {
      ...oldTx,
      concept: txDraft.concept.trim(),
      amountNative: roundMoney(num),
      feeNative: newFeeCalc.fee,
      totalDebitNative: newFeeCalc.totalDebit,
      currency: txDraft.currency,
      amountUSD,
      feeUSD,
      totalDebitUSD: roundMoney(amountUSD + feeUSD),
      accountId: txDraft.accountId,
      paymentMethod: txDraft.paymentMethod,
      block: txDraft.block,
    };

    onUpdateTransaction(oldTx, updatedTx);
    setEditingTxId(null);
  };

  return (
    <div className="p-4 space-y-4">
      {/* Cabecera de Ingreso Editable */}
      <div className="bg-slate-900 text-white p-3.5 rounded-2xl flex items-center justify-between">
        <div>
          <span className="text-[11px] text-slate-400 uppercase font-semibold">Ingreso del Período (USD)</span>
          {editingIncome ? (
            <form onSubmit={handleSaveIncome} className="flex items-center gap-1.5 mt-1">
              <input
                type="number"
                step="0.01"
                value={tempIncome}
                onChange={(e) => setTempIncome(e.target.value)}
                className="w-28 bg-slate-800 border border-emerald-500 rounded-lg px-2 py-1 text-sm font-bold text-white"
                autoFocus
              />
              <button type="submit" className="p-1.5 bg-emerald-600 rounded-lg">
                <Check className="w-4 h-4"/>
              </button>
            </form>
          ) : (
            <div className="flex items-center gap-2 mt-0.5">
              <p className="text-lg font-extrabold text-emerald-400">{formatUSD(incomeUSD)}</p>
              <span className="text-xs text-slate-400">({formatBS(incomeUSD * bcvRate)})</span>
            </div>
          )}
        </div>
        {!isReadOnly && !editingIncome && (
          <button
            onClick={() => {
              setTempIncome(incomeUSD.toString());
              setEditingIncome(true);
            }}
            className="p-2 bg-slate-800 hover:bg-slate-700 rounded-xl text-slate-300"
          >
            <Edit2 className="w-4 h-4"/>
          </button>
        )}
      </div>

      {/* Topes Asignados vs Ejecutado por Bloque */}
      <div className="grid grid-cols-2 gap-2.5">
        {Object.values(BLOCKS).map((blk) => {
          const cap = evaluation.capsUSD[blk.id];
          const spent = spentByBlockUSD[blk.id];
          const remaining = roundMoney(cap - spent);
          const isSelected = selectedBlock === blk.id;
          const over = remaining < 0;

          return (
            <button
              key={blk.id}
              onClick={() => setSelectedBlock(blk.id)}
              className={`p-3 rounded-2xl border-2 text-left transition-all ${
                isSelected ? `${blk.bgLight} ${blk.borderActive}` : 'bg-white border-slate-200'
              }`}
            >
              <div className="flex justify-between items-center">
                <span className={`text-xs font-bold ${blk.textMain}`}>{blk.short}</span>
                <span className="text-[10px] font-semibold text-slate-500">Tope {formatUSD(cap)}</span>
              </div>
              <p className={`text-sm font-extrabold mt-1 ${over ? 'text-rose-600' : 'text-slate-900'}`}>
                Disp: {formatUSD(remaining)}
              </p>
              <p className="text-[10px] text-slate-500">Ejecutado: {formatUSD(spent)}</p>
            </button>
          );
        })}
      </div>

      {/* Formulario de Registro con Comisión Automática */}
      {!isReadOnly && (
        <form onSubmit={handleAddTx} className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm space-y-2.5">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-slate-800">
              Registrar en {BLOCKS[selectedBlock].name}
            </span>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              placeholder="Concepto del movimiento"
              value={concept}
              onChange={(e) => setConcept(e.target.value)}
              className="flex-1 min-w-0 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs"
            />
            <div className="flex items-center bg-slate-50 border border-slate-300 rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => setCurrency((c) => (c === 'BS' ? 'USD' : 'BS'))}
                className="px-2 py-2 bg-slate-200 text-xs font-bold"
              >
                {currency === 'USD' ? '$' : 'Bs'}
              </button>
              <input
                type="number"
                step="0.01"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-24 px-2 py-2 text-xs font-semibold bg-transparent focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <select
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
              className="bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-2 text-xs font-medium"
            >
              {accounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.name} ({acc.currency})
                </option>
              ))}
            </select>

            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-2 text-xs font-medium"
            >
              {Object.values(PAYMENT_METHODS).map((pm) => (
                <option key={pm.id} value={pm.id}>
                  {pm.label} ({(pm.rate * 100).toFixed(2)}%)
                </option>
              ))}
            </select>
          </div>

          {/* Vista previa en vivo de comisión bancaria */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <div className="text-[11px] text-slate-600">
              <span>
                Comisión ({feeCalc.ratePercent}%):{' '}
                <strong>{currency === 'BS' ? formatBS(feeCalc.fee) : formatUSD(feeCalc.fee)}</strong>
              </span>
              <span className="block text-slate-500">
                Débito total: <strong>{formatUSD(previewDebitUSD)}</strong>
              </span>
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3.5 py-2 rounded-xl"
            >
              <Plus className="w-3.5 h-3.5"/> Registrar
            </button>
          </div>
        </form>
      )}

      {/* Lista en Cascada Totalmente Editable */}
      <div className="space-y-2">
        <h3 className="text-xs font-bold text-slate-600 uppercase tracking-wider px-1">
          Movimientos Registrados ({transactions.length})
        </h3>

        {transactions.length === 0 ? (
          <p className="text-center text-xs text-slate-400 py-6 bg-white rounded-2xl border border-dashed border-slate-200">
            Aún no hay movimientos registrados este mes.
          </p>
        ) : (
          transactions.map((tx) => {
            const acc = accounts.find((a) => a.id === tx.accountId);
            const isEditing = editingTxId === tx.id;

            return (
              <div key={tx.id} className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
                {isEditing ? (
                  <div className="space-y-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={txDraft.concept}
                        onChange={(e) => setTxDraft({ ...txDraft, concept: e.target.value })}
                        className="flex-1 bg-slate-50 border border-slate-300 rounded-lg px-2 py-1 text-xs"
                      />
                      <input
                        type="number"
                        step="0.01"
                        value={txDraft.amountNative}
                        onChange={(e) => setTxDraft({ ...txDraft, amountNative: e.target.value })}
                        className="w-24 bg-slate-50 border border-slate-300 rounded-lg px-2 py-1 text-xs font-bold"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <select
                        value={txDraft.block}
                        onChange={(e) => setTxDraft({ ...txDraft, block: e.target.value })}
                        className="bg-slate-50 border border-slate-300 rounded-lg px-2 py-1 text-xs"
                      >
                        {Object.values(BLOCKS).map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.short}
                          </option>
                        ))}
                      </select>
                      <select
                        value={txDraft.accountId}
                        onChange={(e) => setTxDraft({ ...txDraft, accountId: e.target.value })}
                        className="bg-slate-50 border border-slate-300 rounded-lg px-2 py-1 text-xs"
                      >
                        {accounts.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <select
                      value={txDraft.paymentMethod}
                      onChange={(e) => setTxDraft({ ...txDraft, paymentMethod: e.target.value })}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2 py-1 text-xs"
                    >
                      {Object.values(PAYMENT_METHODS).map((pm) => (
                        <option key={pm.id} value={pm.id}>
                          {pm.label}
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={() => saveEditTx(tx)}
                      className="inline-flex items-center gap-1 bg-emerald-600 text-white text-xs font-bold px-3 py-1 rounded-lg"
                    >
                      <Check className="w-3 h-3"/> Conciliar y Guardar
                    </button>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1" onClick={() => startEditTx(tx)}>
                      <div className="flex items-center gap-1.5">
                        <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${BLOCKS[tx.block].bgLight} ${BLOCKS[tx.block].textMain}`}>
                          {BLOCKS[tx.block].short}
                        </span>
                        <p className="text-xs font-bold text-slate-900 truncate">{tx.concept}</p>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        {acc?.name || 'Cuenta'} • {PAYMENT_METHODS[tx.paymentMethod]?.label}
                      </p>
                      {tx.feeNative > 0 && (
                        <p className="text-[10px] text-amber-700 font-medium">
                          Comisión: {tx.currency === 'BS' ? formatBS(tx.feeNative) : formatUSD(tx.feeNative)}
                        </p>
                      )}
                    </div>

                    <div className="text-right shrink-0">
                      <p className="text-xs font-extrabold text-slate-900">{formatUSD(tx.totalDebitUSD)}</p>
                      <p className="text-[11px] text-slate-500">
                        {tx.currency === 'BS' ? formatBS(tx.totalDebitNative) : formatBS(tx.totalDebitUSD * bcvRate)}
                      </p>
                      {!isReadOnly && (
                        <div className="flex items-center justify-end gap-2 mt-1">
                          <button onClick={() => startEditTx(tx)} className="text-slate-400 hover:text-blue-600">
                            <Edit2 className="w-3.5 h-3.5"/>
                          </button>
                          <button
                            onClick={() => onDeleteTransaction(tx)}
                            className="text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5"/>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
