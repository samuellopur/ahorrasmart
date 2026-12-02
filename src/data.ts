/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BudgetSummary, DailyExpense, Transaction } from './types';

export const MOCK_SUMMARY: BudgetSummary = {
  monthlyBudget: 3500000,
  totalSpent: 1245000,
  availableBalance: 2255000,
  spentPercentage: 35.5,
};

export const MOCK_TRANSACTIONS: Transaction[] = [
  {
    id: '1',
    amount: 125000,
    category: 'Alimentación',
    date: '2026-06-23',
    icon: 'Utensils',
    note: 'Almuerzo en Crepes & Waffles',
    location: 'CC Andino, Bogotá',
  },
  {
    id: '2',
    amount: 38500,
    category: 'Transporte',
    date: '2026-06-22',
    icon: 'Bus',
    note: 'Recarga Transmilenio',
    location: 'Estación Calle 100',
  },
  {
    id: '3',
    amount: 250000,
    category: 'Servicios públicos',
    date: '2026-06-20',
    icon: 'Zap',
    note: 'Pago luz Codensa',
    location: 'Pago en línea',
  },
  {
    id: '4',
    amount: 85000,
    category: 'Ropa y compras',
    date: '2026-06-18',
    icon: 'ShoppingBag',
    note: 'Camiseta nueva Zara',
    location: 'CC Unicentro, Bogotá',
  },
  {
    id: '5',
    amount: 45000,
    category: 'Entretenimiento',
    date: '2026-06-15',
    icon: 'Film',
    note: 'Entradas Cine Colombia',
    location: 'CC Titan Plaza',
  },
  {
    id: '6',
    amount: 12000,
    category: 'Alimentación',
    date: '2026-06-23',
    icon: 'Utensils',
    note: 'Café Juan Valdez',
    location: 'Calle 72',
  },
  {
    id: '7',
    amount: 50000,
    category: 'Transporte',
    date: '2026-06-21',
    icon: 'Bus',
    note: 'Viaje en Uber',
    location: 'Chapinero Alto',
  },
];

export const MOCK_DAILY_EXPENSES: DailyExpense[] = [
  { day: 1, amount: 45000 },
  { day: 3, amount: 120000 },
  { day: 5, amount: 35000 },
  { day: 7, amount: 85000 },
  { day: 10, amount: 200000 },
  { day: 12, amount: 55000 },
  { day: 15, amount: 45000 },
  { day: 18, amount: 85000 },
  { day: 20, amount: 250000 },
  { day: 22, amount: 38500 },
  { day: 23, amount: 125000 },
];
