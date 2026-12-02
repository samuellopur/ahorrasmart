/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Landmark, ArrowRight, AlertCircle, Sparkles, Check } from 'lucide-react';
import { formatCOP } from '../utils';

interface InitialBudgetModalProps {
  key?: React.Key;
  userEmail?: string | null;
  onSaveBudget: (budget: number) => Promise<void>;
}


const PRESET_BUDGETS = [1500000, 2500000, 3500000, 5000000];

export const InitialBudgetModal = ({ userEmail, onSaveBudget }: InitialBudgetModalProps) => {
  const [budgetInput, setBudgetInput] = useState('3500000');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const val = Number(budgetInput);
    if (!budgetInput || isNaN(val) || val <= 0) {
      setError('Por favor ingresa un presupuesto mensual válido mayor a 0 COP.');
      return;
    }

    setLoading(true);
    try {
      await onSaveBudget(val);
    } catch (err: any) {
      console.error('Error saving initial budget:', err);
      setError('No se pudo guardar el presupuesto inicial. Intenta nuevamente.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-950/75 backdrop-blur-md overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-[2.5rem] shadow-2xl border border-gray-100 dark:border-slate-800 overflow-hidden my-8 transition-colors"
      >
        {/* Header */}
        <div className="p-8 bg-slate-900 dark:bg-slate-950 text-white text-center relative overflow-hidden border-b border-slate-800 transition-colors">
          <div className="w-16 h-16 bg-[#10b981]/20 rounded-3xl flex items-center justify-center mx-auto mb-4 border border-[#10b981]/30 shadow-lg">
            <Sparkles size={32} className="text-[#10b981]" />
          </div>
          <h2 className="text-2xl font-black tracking-tight text-white">
            ¡Bienvenido a AhorraSmart!
          </h2>
          <p className="text-xs text-slate-400 font-medium mt-1">
            {userEmail ? `Sesión iniciada como ${userEmail}` : 'Configuración de cuenta nueva'}
          </p>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-6 sm:p-8 space-y-6">
          <div className="text-center">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              ¿Cuál es tu presupuesto mensual para este mes?
            </h3>
            <p className="text-xs text-gray-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
              Tu cuenta inicia desde cero. Este monto servirá para medir tu gasto y calcular tu saldo disponible.
            </p>
          </div>

          {error && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              className="p-3 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/30 rounded-2xl flex items-center gap-2.5 text-red-600 dark:text-red-400 text-xs font-semibold"
            >
              <AlertCircle size={16} className="shrink-0" />
              <span>{error}</span>
            </motion.div>
          )}

          {/* Amount Display and Input */}
          <div className="text-center bg-gray-50 dark:bg-slate-800/50 p-6 rounded-3xl border border-gray-100 dark:border-slate-800">
            <label className="text-[10px] font-bold text-gray-400 dark:text-slate-500 uppercase tracking-widest block mb-1">
              Presupuesto Mensual
            </label>
            <div className="relative inline-block max-w-full">
              <span className="absolute left-0 top-1/2 -translate-y-1/2 text-2xl font-bold text-gray-400 dark:text-slate-500">$</span>
              <input
                type="number"
                min="1000"
                step="any"
                value={budgetInput}
                onChange={(e) => setBudgetInput(e.target.value)}
                className="w-full text-4xl sm:text-5xl font-black text-slate-900 dark:text-white bg-transparent focus:outline-none placeholder-gray-300 dark:placeholder-slate-700 text-center pl-8 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none transition-colors"
                placeholder="0"
                required
                autoFocus
              />
            </div>
            <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-2 font-bold">
              {budgetInput && !isNaN(Number(budgetInput)) ? formatCOP(Number(budgetInput)) : '0 COP'}
            </p>
          </div>

          {/* Presets */}
          <div>
            <label className="text-[10px] font-bold text-gray-400 dark:text-slate-400 uppercase tracking-widest block mb-2 text-center">
              O elige un monto sugerido:
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {PRESET_BUDGETS.map((amount) => {
                const isSelected = budgetInput === amount.toString();
                return (
                  <button
                    key={amount}
                    type="button"
                    onClick={() => setBudgetInput(amount.toString())}
                    className={`py-2 px-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#10b981] bg-[#ecfdf5] dark:bg-emerald-500/10 text-[#10b981]'
                        : 'border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:border-gray-300 dark:hover:border-slate-600'
                    }`}
                  >
                    {formatCOP(amount)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Submit button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 bg-[#10b981] hover:bg-[#0d9488] text-white rounded-2xl font-bold text-base shadow-lg shadow-emerald-200/50 dark:shadow-none transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <span>Guardar Presupuesto y Empezar</span>
                <ArrowRight size={18} />
              </>
            )}
          </button>
        </form>
      </motion.div>
    </div>
  );
};
