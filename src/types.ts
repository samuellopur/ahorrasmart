/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Transaction {
  id: string;
  amount: number;
  category: string;
  date: string;
  icon: string;
  note?: string;
  description?: string;
  location?: string;
}

export type View = 'dashboard' | 'movements' | 'detail' | 'add-expense';

export interface DailyExpense {
  day: number;
  amount: number;
}

export interface BudgetSummary {
  monthlyBudget: number;
  totalSpent: number;
  availableBalance: number;
  spentPercentage: number;
}
