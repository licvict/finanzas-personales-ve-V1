import React, { useState } from 'react';
import { Plus, Trash2, AlertTriangle, Edit2, Check } from 'lucide-react';
import { BLOCKS, FREQUENCIES, TERM_OPTIONS } from '../types/finance';
import {
  formatUSD,
  formatBS,
  toUSD,
  toBS,
  calculateProratedQuota,
  evaluateBudget,
} from '../utils/mathEngine';

export default function BudgetView({
  frequency,
  onChangeFrequency,
  budgetItems,
  incomeUSD,
  bcvRate,
  isReadOnly,
  onAddBudgetItem,
  onUpdateBudgetItem,
  onDeleteBudgetItem,
}) {
  const [selectedBlock, setSelectedBlock] = useState('fijos');
  const [concept, setConcept] = useState('');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [termMonths, setTermMonths] = useState(12);
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState({});

  const evaluation = evaluateBudget(budgetItems, frequency, incomeUSD);
  const isProratedBlock = selectedBlock === 'deudas' || selectedBlock === 'ahorros';

  // Vista previa de conversión y prorrateo antes de guardar
  const numericAmount = parseFloat(amount) || 0;
  const rawUSD = toUSD(numericAmount, currency, bcvRate);
  const rawBS = toBS(numericAmount, currency, bcvRate);
  const previewProration = isProratedBlock
    ? calculateProratedQuota(rawUSD, termMonths, frequency)
    : { periodicAmountUSD: rawUSD, totalPeriods: 1 };

  const handleAdd = (e) => {
    e.preventDefault();
    if (isReadOnly || !concept.trim() || rawUSD <= 0) return;

    onAddBudgetItem({
      id: `b_${Date.now()}`,
      block: selectedBlock,
      concept: concept.trim(),
      amountUSD: rawUSD,
      totalGoalUSD: isProratedBlock ? rawUSD : null,
      termMonths: isProratedBlock ? Number(termMonths) : null,
    });

    setConcept('');
    setAmount('');
  };

  const startEdit = (item) => {
    if (isReadOnly) return;
    setEditingId(item.id);
    setEditDraft({
      concept: item.concept,
      amountUSD: item.totalGoalUSD || item.amountUSD,
      termMonths: item.termMonths || 12,
    });
  };

  const saveEdit = (id) => {
    const parsed = parseFloat(editDraft.amountUSD);
    if (editDraft.concept.trim() && parsed > 0) {
      onUpdateBudgetItem(id, {
        concept: editDraft.concept.trim(),
        amountUSD: parsed,
        totalGoalUSD: parsed,
        termMonths: Number(editDraft.termMonths),
      });
    }
    setEditingId(null);
  };

  const filteredItems = evaluation.enrichedItems.filter((i) => i.block === selectedBlock);

  return (
    <div className="p-4 space-y-4">
      {/* Selector de Periodicidad */}
      <div className="bg-slate-200/80 p-1 rounded-xl grid grid-cols-3 gap-1">
        {Object.entries(FREQUENCIES).map(([key, cfg]) => (
          <button
            key={key}
            disabled={isReadOnly}
            onClick={() => onChangeFrequency(key)}
            className={`py-2 rounded-lg text-xs font-bold transition-all ${
              frequency === key
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {cfg.label}
          </button>
        ))}
      </div>

      {/* Alerta si el presupuesto excede el ingreso */}
      {evaluation.exceedsIncome && (
        <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-50 border border-rose-300 text-rose-800">
          <AlertTriangle className="w-5 h-5 shrink-0 text-rose-600 mt-0.5"/>
          <div className="text-xs">
            <p className="font-bold">Presupuesto excede tu ingreso en {formatUSD(evaluation.deficitUSD)}</p>
            <p className="text-rose-700 mt-0.5">
              Ajusta tus gastos variables, plazos de deuda o metas para equilibrar el período.
            </p>
          </div>
        </div>
      )}

      {/* Cuadrícula 2x2 de los 4 Bloques con Ponderación Automática */}
      <div className="grid grid-cols-2 gap-2.5">
        {Object.values(BLOCKS).map((blk) => {
          const isSelected = selectedBlock === blk.id;
          const pct = evaluation.percentages[blk.id];
          const amountBlockUSD = evaluation.blockTotals[blk.id];

          return (
            <button
              key={blk.id}
              onClick={() => setSelectedBlock(blk.id)}
              className={`p-3 rounded-2xl border-2 text-left transition-all ${
                isSelected
                  ? `${blk.bgLight} ${blk.borderActive} shadow-sm`
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className={`text-xs font-bold ${blk.textMain}`}>{blk.short}</span>
                <span className="text-xs font-extrabold bg-white px-2 py-0.5 rounded-full border border-slate-200 text-slate-800">
                  {pct.toFixed(1)}%
                </span>
              </div>
              <p className="text-base font-extrabold text-slate-900 mt-1.5">{formatUSD(amountBlockUSD)}</p>
              <p className="text-[11px] text-slate-500">{formatBS(amountBlockUSD * bcvRate)}</p>
            </button>
          );
        })}
      </div>

      {/* Bandeja Superior de Carga Rápida */}
      {!isReadOnly && (
        <form onSubmit={handleAdd} className="bg-white p-3.5 rounded-2xl border border-slate-200 shadow-sm space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-700">
              Agregar a {BLOCKS[selectedBlock].name}
            </span>
            {isProratedBlock && (
              <span className="text-[10px] font-semibold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full">
                Prorrateo automático ({FREQUENCIES[frequency].label})
              </span>
            )}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              placeholder={
                selectedBlock === 'deudas'
                  ? 'Ej. Tarjeta / Préstamo'
                  : selectedBlock === 'ahorros'
                  ? 'Ej. Fondo Emergencia'
                  : 'Concepto'
              }
              value={concept}
              onChange={(e) => setConcept(e.target.value)}
              className="flex-1 min-w-0 bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-xs focus:outline-none focus:border-emerald-500"
            />
            <div className="flex items-center bg-slate-50 border border-slate-300 rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => setCurrency((c) => (c === 'USD' ? 'BS' : 'USD'))}
                className="px-2 py-2 bg-slate-200 text-xs font-bold text-slate-800"
              >
                {currency === 'USD' ? '$' : 'Bs'}
              </button>
              <input
                type="number"
                step="0.01"
                placeholder={isProratedBlock ? 'Total' : 'Monto'}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-24 px-2 py-2 text-xs font-semibold bg-transparent focus:outline-none"
              />
            </div>
          </div>

          {/* Selector de Plazo cuando el bloque es Deudas o Metas de Ahorro */}
          {isProratedBlock && (
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="text-xs text-slate-600 font-medium">Plazo objetivo:</span>
              <select
                value={termMonths}
                onChange={(e) => setTermMonths(Number(e.target.value))}
                className="bg-slate-50 border border-slate-300 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-slate-800"
              >
                {TERM_OPTIONS.map((opt) => (
                  <option key={opt.months} value={opt.months}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Vista previa bimoneda y cuota periódica */}
          <div className="flex items-center justify-between pt-1 border-t border-slate-100">
            <div className="text-[11px] text-slate-500">
              {numericAmount > 0 ? (
                isProratedBlock ? (
                  <span>
                    Cuota: <strong className="text-slate-900">{formatUSD(previewProration.periodicAmountUSD)}</strong>/
                    {FREQUENCIES[frequency].unitLabel} ({previewProration.totalPeriods} cuotas)
                  </span>
                ) : (
                  <span>
                    Equiv: <strong className="text-slate-800">{currency === 'USD' ? formatBS(rawBS) : formatUSD(rawUSD)}</strong>
                  </span>
                )
              ) : (
                <span>Ingresa un monto para calcular</span>
              )}
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-1 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold px-3.5 py-2 rounded-xl"
            >
              <Plus className="w-3.5 h-3.5"/> Añadir
            </button>
          </div>
        </form>
      )}

      {/* Lista en Cascada Editable del Bloque Activo */}
      <div className="space-y-2">
        <div className="flex justify-between items-center px-1">
          <h3 className="text-xs font-bold text-slate-600 uppercase tracking-wider">
            Partidas en {BLOCKS[selectedBlock].name} ({filteredItems.length})
          </h3>
          <span className="text-xs font-bold text-slate-800">
            Total Bloque: {formatUSD(evaluation.blockTotals[selectedBlock])}
          </span>
        </div>

        {filteredItems.length === 0 ? (
          <p className="text-center text-xs text-slate-400 py-6 bg-white rounded-2xl border border-dashed border-slate-200">
            Sin partidas en este bloque. Usa la bandeja superior para agregar.
          </p>
        ) : (
          filteredItems.map((item) => {
            const isEditing = editingId === item.id;
            return (
              <div
                key={item.id}
                className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs flex items-center justify-between gap-2"
              >
                {isEditing ? (
                  <div className="flex-1 space-y-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={editDraft.concept}
                        onChange={(e) => setEditDraft({ ...editDraft, concept: e.target.value })}
                        className="flex-1 bg-slate-50 border border-slate-300 rounded-lg px-2 py-1 text-xs"
                      />
                      <input
                        type="number"
                        step="0.01"
                        value={editDraft.amountUSD}
                        onChange={(e) => setEditDraft({ ...editDraft, amountUSD: e.target.value })}
                        className="w-24 bg-slate-50 border border-slate-300 rounded-lg px-2 py-1 text-xs font-bold"
                      />
                    </div>
                    {(item.block === 'deudas' || item.block === 'ahorros') && (
                      <select
                        value={editDraft.termMonths}
                        onChange={(e) => setEditDraft({ ...editDraft, termMonths: Number(e.target.value) })}
                        className="w-full bg-slate-50 border border-slate-300 rounded-lg px-2 py-1 text-xs"
                      >
                        {TERM_OPTIONS.map((o) => (
                          <option key={o.months} value={o.months}>
                            Plazo: {o.label}
                          </option>
                        ))}
                      </select>
                    )}
                    <button
                      onClick={() => saveEdit(item.id)}
                      className="inline-flex items-center gap-1 bg-emerald-600 text-white text-xs font-bold px-3 py-1 rounded-lg"
                    >
                      <Check className="w-3 h-3"/> Guardar
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="min-w-0 flex-1" onClick={() => startEdit(item)}>
                      <p className="text-xs font-bold text-slate-900 truncate">{item.concept}</p>
                      {item.block === 'deudas' || item.block === 'ahorros' ? (
                        <p className="text-[11px] text-slate-500">
                          Total: {formatUSD(item.totalGoalUSD)} • {item.totalPeriods} cuotas ({item.termMonths}m)
                        </p>
                      ) : (
                        <p className="text-[11px] text-slate-500">{formatBS(item.effectivePeriodUSD * bcvRate)}</p>
                      )}
                    </div>

                    <div className="text-right shrink-0">
                      <p className="text-xs font-extrabold text-slate-900">
                        {formatUSD(item.effectivePeriodUSD)}
                        {(item.block === 'deudas' || item.block === 'ahorros') && (
                          <span className="text-[10px] font-normal text-slate-500">/{FREQUENCIES[frequency].unitLabel}</span>
                        )}
                      </p>
                      {!isReadOnly && (
                        <div className="flex items-center justify-end gap-2 mt-1">
                          <button onClick={() => startEdit(item)} className="text-slate-400 hover:text-blue-600">
                            <Edit2 className="w-3.5 h-3.5"/>
                          </button>
                          <button
                            onClick={() => onDeleteBudgetItem(item.id)}
                            className="text-slate-400 hover:text-rose-600"
                          >
                            <Trash2 className="w-3.5 h-3.5"/>
                          </button>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
