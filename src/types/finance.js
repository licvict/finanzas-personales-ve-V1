export const MONTHS = [
  'Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun',
  'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'
];

export const FREQUENCIES = {
  semanal: { label: 'Semanal', periodsPerYear: 52, unitLabel: 'sem' },
  quincenal: { label: 'Quincenal', periodsPerYear: 26, unitLabel: 'quinc' },
  mensual: { label: 'Mensual', periodsPerYear: 12, unitLabel: 'mes' },
};

// Plazos estándar en meses para prorrateo uniforme de Deudas y Metas de Ahorro
export const TERM_OPTIONS = [
  { months: 3, label: '3 Meses' },
  { months: 6, label: '6 Meses' },
  { months: 12, label: '1 Año (12m)' },
  { months: 24, label: '2 años (24m)' },
];

export const BLOCKS = {
  fijos: {
    id: 'fijos',
    name: 'Gastos Fijos',
    short: 'Fijos',
    color: 'blue',
    bgLight: 'bg-blue-50',
    textMain: 'text-blue-700',
    borderActive: 'border-blue-600',
    barColor: 'bg-blue-600',
  },
  variables: {
    id: 'variables',
    name: 'Gastos Variables',
    short: 'Variables',
    color: 'amber',
    bgLight: 'bg-amber-50',
    textMain: 'text-amber-700',
    borderActive: 'border-amber-500',
    barColor: 'bg-amber-500',
  },
  deudas: {
    id: 'deudas',
    name: 'Deudas',
    short: 'Deudas',
    color: 'rose',
    bgLight: 'bg-rose-50',
    textMain: 'text-rose-700',
    borderActive: 'border-rose-600',
    barColor: 'bg-rose-600',
  },
  ahorros: {
    id: 'ahorros',
    name: 'Metas de Ahorro',
    short: 'Ahorros',
    color: 'emerald',
    bgLight: 'bg-emerald-50',
    textMain: 'text-emerald-700',
    borderActive: 'border-emerald-600',
    barColor: 'bg-emerald-600',
  },
};

// Normativa de comisiones bancarias venezolanas (configurable)
export const PAYMENT_METHODS = {
  pago_movil: { id: 'pago_movil', label: 'Pago Móvil (Otros Bancos)', rate: 0.003 }, // 0,30%
  transf_inter: { id: 'transf_inter', label: 'Transferencia Interbancaria', rate: 0.003 }, // 0,30%
  pos: { id: 'pos', label: 'Punto de Venta / Biopago', rate: 0 }, // 0,00%
  mismo_banco: { id: 'mismo_banco', label: 'Transf. / Pago Móvil Mismo Banco', rate: 0 }, // 0,00%
  efectivo_divisa: { id: 'efectivo_divisa', label: 'Efectivo / Zelle / Divisas', rate: 0 }, // 0,00%
};

export const INITIAL_ACCOUNTS = [
  { id: 'acc_bdv', name: 'Banco de Venezuela', code: '0102', currency: 'BS', balance: 18500.00 },
  { id: 'acc_banesco', name: 'Banesco', code: '0134', currency: 'BS', balance: 9200.00 },
  { id: 'acc_zelle', name: 'Zelle / Efectivo USD', code: 'USD', currency: 'USD', balance: 420.00 },
];

export const createEmptyMonthData = (templateItems = []) => ({
  incomeUSD: 0,
  budgetItems: templateItems.map((item) => ({
    ...item,
    id: `b_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
  })),
  transactions: [],
});
