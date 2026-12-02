/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Save, Utensils, Bus, Zap, ShoppingBag, Film, MoreHorizontal } from 'lucide-react';
import { Transaction } from '../types';

interface AddExpenseFormProps {
  onBack: () => void;
  onSave: (transaction: Omit<Transaction, 'id' | 'icon'>) => void;
}

const CATEGORIES = [
  { id: 'Alimentación', icon: Utensils, label: 'Alimentación' },
  { id: 'Transporte', icon: Bus, label: 'Transporte' },
  { id: 'Servicios públicos', icon: Zap, label: 'Servicios' },
  { id: 'Ropa y compras', icon: ShoppingBag, label: 'Compras' },
  { id: 'Entretenimiento', icon: Film, label: 'Ocio' },
  { id: 'Otro', icon: MoreHorizontal, label: 'Otro' },
];


export const AddExpenseForm = ({ onBack, onSave }: AddExpenseFormProps) => {
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0].id);
  const [note, setNote] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount) return;

    onSave({
      amount: Number(amount),
      category,
      date: new Date().toISOString().split('T')[0],
      note,
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="max-w-md mx-auto bg-white dark:bg-slate-900 rounded-3xl shadow-xl border border-gray-100 dark:border-slate-800 overflow-hidden transition-colors"
    >
      <div className="p-6 bg-slate-900 dark:bg-slate-950 text-white flex items-center justify-between transition-colors">
        <button onClick={onBack} className="p-2 hover:bg-slate-800 rounded-xl transition-colors">
          <ArrowLeft size={20} />
        </button>
        <h2 className="font-bold text-lg">Registrar Gasto</h2>
        <div className="w-9" /> {/* Spacer */}
      </div>

      <form onSubmit={handleSubmit} className="p-8 space-y-8">
        {/* Amount Input */}
        <div className="text-center">
          <label className="text-[10px] font-bold text-gray-400 dark:text-slate-500 uppercase tracking-widest block mb-2">Monto del Gasto</label>
          <div className="relative inline-block">
            <span className="absolute left-0 top-1/2 -translate-y-1/2 text-2xl font-bold text-gray-300 dark:text-slate-700 transition-colors">$</span>
            <input
              autoFocus
              type="number"
              placeholder="0"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full text-5xl font-black text-slate-900 dark:text-white bg-transparent focus:outline-none placeholder-gray-100 dark:placeholder-slate-800 text-center pl-8 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none transition-colors"
            />
          </div>
          <p className="text-xs text-gray-400 dark:text-slate-500 mt-2 font-medium transition-colors">COP</p>
        </div>

        {/* Category Selection */}
        <div>
          <label className="text-[10px] font-bold text-gray-400 dark:text-slate-500 uppercase tracking-widest block mb-4">Categoría</label>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 sm:gap-3">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const isSelected = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`flex flex-col items-center gap-2 p-3 rounded-2xl border-2 transition-all ${
                    isSelected 
                      ? 'border-[#10b981] bg-[#ecfdf5] dark:bg-emerald-500/10 text-[#10b981]' 
                      : 'border-gray-50 dark:border-slate-800 bg-gray-50 dark:bg-slate-800 text-gray-400 dark:text-slate-500 hover:border-gray-200 dark:hover:border-slate-700'
                  }`}
                >
                  <Icon size={20} />
                  <span className="text-[9px] font-bold truncate w-full text-center">{cat.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Note Input */}
        <div>
          <label className="text-[10px] font-bold text-gray-400 dark:text-slate-500 uppercase tracking-widest block mb-2">Nota (Opcional)</label>
          <input
            type="text"
            placeholder="¿En qué gastaste?"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="w-full p-4 bg-gray-50 dark:bg-slate-800 rounded-2xl border-2 border-transparent focus:border-gray-100 dark:focus:border-slate-700 focus:bg-white dark:focus:bg-slate-900 transition-all text-sm font-medium text-slate-900 dark:text-white placeholder-gray-300 dark:placeholder-slate-600"
          />
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          className="w-full py-4 bg-[#10b981] text-white rounded-2xl font-bold text-lg shadow-lg shadow-emerald-100 dark:shadow-none hover:bg-[#0d9488] active:scale-[0.98] transition-all flex items-center justify-center gap-2"
        >
          <Save size={20} />
          Guardar Gasto
        </button>
      </form>
    </motion.div>
  );
};
