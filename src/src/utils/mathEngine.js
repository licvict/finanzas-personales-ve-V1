import { FREQUENCIES, PAYMENT_METHODS } from '../types/finance';

// Redondeo bancario exacto a 2 decimales usando enteros
export const roundMoney = (val) => Math.round((Number(val) + Number.EPSILON) * 100) / 100;

export const formatUSD = (amount) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 }).format(roundMoney(amount || 0));

export const formatBS = (amount) =>
  `Bs. ${new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(roundMoney(amount || 0))}`;

// Conversión bidireccional exacta con Tasa BCV
export const toUSD = (amount, currency, rate) => {
  if (!rate || rate <= 0) return 0;
  return currency === 'USD' ? roundMoney(amount) : roundMoney(amount / rate);
};

export const toBS = (amount, currency, rate) => {
  if (!rate || rate <= 0) return 0;
  return currency === 'BS' ? roundMoney(amount) : roundMoney(amount * rate);
};

/**
 * Prorrateo unificado para Deudas y Metas de Ahorro:
 * Convierte el plazo en meses a años (termMonths / 12) y lo multiplica por los períodos/año
 * de la frecuencia seleccionada (52 semanal, 26 quincenal, 12 mensual).
 */
export const calculateProratedQuota = (totalAmountUSD, termMonths, frequencyKey) => {
  const freq = FREQUENCIES[frequencyKey] || FREQUENCIES.quincenal;
  const totalPeriods = Math.max(1, Math.round((termMonths / 12) * freq.periodsPerYear));
  const periodicAmountUSD = roundMoney(totalAmountUSD / totalPeriods);
  return {
    periodicAmountUSD,
    totalPeriods,
  };
};

// Cálculo de comisión bancaria venezolana
export const calculateBankFee = (amount, paymentMethodKey) => {
  const method = PAYMENT_METHODS[paymentMethodKey] || PAYMENT_METHODS.pos;
  const fee = roundMoney(amount * method.rate);
  const totalDebit = roundMoney(amount + fee);
  return {
    ratePercent: roundMoney(method.rate * 100),
    fee,
    totalDebit,
  };
};

// Calcula los montos presupuestados por bloque, peso porcentual (%) y topes en USD
export const evaluateBudget = (budgetItems, frequencyKey, incomeUSD) => {
  const blockTotals = { fijos: 0, variables: 0, deudas: 0, ahorros: 0 };

  const enrichedItems = budgetItems.map((item) => {
    let effectivePeriodUSD = roundMoney(item.amountUSD);
    let totalPeriods = 1;

    if (item.block === 'deudas' || item.block === 'ahorros') {
      const prorated = calculateProratedQuota(item.totalGoalUSD || item.amountUSD, item.termMonths || 12, frequencyKey);
      effectivePeriodUSD = prorated.periodicAmountUSD;
      totalPeriods = prorated.totalPeriods;
    }

    blockTotals[item.block] = roundMoney(blockTotals[item.block] + effectivePeriodUSD);
    return { ...item, effectivePeriodUSD, totalPeriods };
  });

  const totalBudgetedUSD = roundMoney(
    blockTotals.fijos + blockTotals.variables + blockTotals.deudas + blockTotals.ahorros
  );

  // Ponderación porcentual automática según el peso de cada bloque sobre el total presupuestado
  const percentages = {
    fijos: totalBudgetedUSD > 0 ? roundMoney((blockTotals.fijos / totalBudgetedUSD) * 100) : 0,
    variables: totalBudgetedUSD > 0 ? roundMoney((blockTotals.variables / totalBudgetedUSD) * 100) : 0,
    deudas: totalBudgetedUSD > 0 ? roundMoney((blockTotals.deudas / totalBudgetedUSD) * 100) : 0,
    ahorros: totalBudgetedUSD > 0 ? roundMoney((blockTotals.ahorros / totalBudgetedUSD) * 100) : 0,
  };

  // Topes reales asignados sobre el ingreso efectivo del período
  const capsUSD = {
    fijos: incomeUSD > 0 ? roundMoney((incomeUSD * percentages.fijos) / 100) : blockTotals.fijos,
    variables: incomeUSD > 0 ? roundMoney((incomeUSD * percentages.variables) / 100) : blockTotals.variables,
    deudas: incomeUSD > 0 ? roundMoney((incomeUSD * percentages.deudas) / 100) : blockTotals.deudas,
    ahorros: incomeUSD > 0 ? roundMoney((incomeUSD * percentages.ahorros) / 100) : blockTotals.ahorros,
  };

  const exceedsIncome = incomeUSD > 0 && totalBudgetedUSD > incomeUSD;

  return {
    enrichedItems,
    blockTotals,
    totalBudgetedUSD,
    percentages,
    capsUSD,
    exceedsIncome,
    deficitUSD: exceedsIncome ? roundMoney(totalBudgetedUSD - incomeUSD) : 0,
  };
};
