/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sparkles,
  X,
  Send,
  Mic,
  Square,
  Paperclip,
  Image as ImageIcon,
  CheckCircle2,
  AlertTriangle,
  Bot,
  User,
  Calendar,
  Tag,
  DollarSign,
  FileAudio,
  Trash2,
  RefreshCw,
  Camera
} from 'lucide-react';
import { formatCOP } from '../utils';

export interface AssistantExpenseData {
  amount: number;
  date: string;
  description: string;
  category: string;
}

export interface AssistantContext {
  userName: string;
  today: string;
  monthlyBudget: string;
  availableBalance: string;
  totalSpent: string;
}

interface AssistantDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  context: AssistantContext;
  onRegisterExpense: (expense: AssistantExpenseData) => Promise<void> | void;
}

interface MessageAttachment {
  type: 'image' | 'audio';
  mimeType: string;
  base64Data: string;
  fileName?: string;
  previewUrl?: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  attachment?: {
    type: 'image' | 'audio';
    name?: string;
    previewUrl?: string;
  };
  registeredExpense?: AssistantExpenseData;
  timestamp: string;
  error?: boolean;
}

export const AssistantDrawer: React.FC<AssistantDrawerProps> = ({
  isOpen,
  onClose,
  context,
  onRegisterExpense,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      id: 'welcome',
      role: 'assistant',
      text: `¡Hola ${context.userName || 'amigo'}! 👋 Soy tu Asistente Financiero inteligente. Puedo ayudarte a registrar gastos escribiendo en lenguaje natural (ej. "Gasté 45.000 en almuerzo hoy"), enviándome fotos de tus recibos o facturas, o grabando una nota de voz con tu micrófono. También puedes consultarme si te alcanza para alguna compra.`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    },
  ]);

  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [selectedAttachment, setSelectedAttachment] = useState<MessageAttachment | null>(null);

  // Audio recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<NodeJS.Timeout | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const textInputRef = useRef<HTMLInputElement>(null);

  // Auto-scroll on new messages
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    if (isOpen) {
      setTimeout(scrollToBottom, 150);
      textInputRef.current?.focus();
    }
  }, [isOpen, messages, scrollToBottom]);

  // Audio recording timer
  useEffect(() => {
    if (isRecording) {
      recordingTimerRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      if (recordingTimerRef.current) {
        clearInterval(recordingTimerRef.current);
      }
      setRecordingSeconds(0);
    }
    return () => {
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
    };
  }, [isRecording]);

  // Start voice recording
  const handleStartRecording = async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        alert('Tu navegador no soporta grabación de audio.');
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];

      // Determine supported mimeType
      let mimeType = 'audio/webm';
      if (!MediaRecorder.isTypeSupported('audio/webm')) {
        if (MediaRecorder.isTypeSupported('audio/mp4')) {
          mimeType = 'audio/mp4';
        } else if (MediaRecorder.isTypeSupported('audio/ogg')) {
          mimeType = 'audio/ogg';
        } else {
          mimeType = '';
        }
      }

      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        stream.getTracks().forEach((track) => track.stop());

        // Convert audioBlob to base64
        const reader = new FileReader();
        reader.onloadend = () => {
          const base64Data = (reader.result as string).split(',')[1];
          setSelectedAttachment({
            type: 'audio',
            mimeType: audioBlob.type || 'audio/webm',
            base64Data,
            fileName: `nota-de-voz-${new Date().toLocaleTimeString().replace(/:/g, '')}.webm`,
          });
        };
        reader.readAsDataURL(audioBlob);
      };

      recorder.start(250);
      setIsRecording(true);
    } catch (err: any) {
      console.error('Error accessing microphone:', err);
      alert('No se pudo acceder al micrófono. Por favor permite los permisos de audio en tu navegador.');
    }
  };

  // Stop voice recording
  const handleStopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  // Cancel voice recording
  const handleCancelRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.onstop = null;
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream.getTracks().forEach((t) => t.stop());
      audioChunksRef.current = [];
      setIsRecording(false);
      setRecordingSeconds(0);
    }
  };

  // Handle file picker selection (images or audio)
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const isImage = file.type.startsWith('image/');
    const isAudio = file.type.startsWith('audio/');

    if (!isImage && !isAudio) {
      alert('Solo se admiten archivos de imagen (recibos/facturas) o de audio (notas de voz).');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      const fullData = reader.result as string;
      const base64Data = fullData.split(',')[1];
      setSelectedAttachment({
        type: isImage ? 'image' : 'audio',
        mimeType: file.type,
        base64Data,
        fileName: file.name,
        previewUrl: isImage ? fullData : undefined,
      });
    };
    reader.readAsDataURL(file);

    // Reset input value to allow selecting same file again if desired
    e.target.value = '';
  };

  // Send message to Gemini server
  const handleSendMessage = async () => {
    const textToSend = inputMessage.trim();
    if (!textToSend && !selectedAttachment) return;
    if (isLoading) return;

    const userMessageId = 'user-' + Date.now();
    const timeNow = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const newUserMessage: ChatMessage = {
      id: userMessageId,
      role: 'user',
      text: textToSend,
      attachment: selectedAttachment
        ? {
            type: selectedAttachment.type,
            name: selectedAttachment.fileName,
            previewUrl: selectedAttachment.previewUrl,
          }
        : undefined,
      timestamp: timeNow,
    };

    setMessages((prev) => [...prev, newUserMessage]);
    setInputMessage('');
    const attachmentPayload = selectedAttachment;
    setSelectedAttachment(null);
    setIsLoading(true);

    try {
      // Build lightweight message history for LLM
      const historyPayload = messages.slice(-10).map((m) => ({
        role: m.role,
        text: m.text,
      }));

      const res = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: textToSend,
          history: historyPayload,
          attachment: attachmentPayload
            ? {
                mimeType: attachmentPayload.mimeType,
                base64Data: attachmentPayload.base64Data,
                type: attachmentPayload.type,
              }
            : undefined,
          context: {
            userName: context.userName,
            today: context.today,
            monthlyBudget: context.monthlyBudget,
            availableBalance: context.availableBalance,
            totalSpent: context.totalSpent,
          },
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        let errorMsg = 'Ocurrió un error inesperado al procesar tu solicitud.';

        if (res.status === 503 || data.error === 'high_demand') {
          errorMsg = 'El asistente está muy solicitado en este momento. Por favor, intenta de nuevo en un minuto.';
        } else if (res.status === 429 || data.error === 'quota_exhausted') {
          errorMsg = 'He alcanzado mi límite de mensajes por ahora. Intenta de nuevo más tarde.';
        } else if (data.message) {
          errorMsg = data.message;
        }

        setMessages((prev) => [
          ...prev,
          {
            id: 'err-' + Date.now(),
            role: 'assistant',
            text: errorMsg,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            error: true,
          },
        ]);
        return;
      }

      // Check for functionCalls
      let registered: AssistantExpenseData | undefined;

      if (data.functionCalls && Array.isArray(data.functionCalls)) {
        for (const call of data.functionCalls) {
          if (call.name === 'registerExpense' && call.args) {
            const { amount, date, description, category } = call.args;
            const validExpense: AssistantExpenseData = {
              amount: Number(amount),
              date: String(date || context.today),
              description: String(description || 'Gasto registrado con Asistente'),
              category: String(category || 'Otro'),
            };

            // Execute client-side addition immediately
            await onRegisterExpense(validExpense);
            registered = validExpense;
          }
        }
      }

      const botText = data.text && data.text.trim()
        ? data.text
        : registered
        ? `¡Listo, ${context.userName}! He registrado tu gasto exitosamente en tu presupuesto.`
        : 'He procesado tu solicitud.';

      setMessages((prev) => [
        ...prev,
        {
          id: 'asst-' + Date.now(),
          role: 'assistant',
          text: botText,
          registeredExpense: registered,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch (err: any) {
      console.error('Error contacting assistant API:', err);
      setMessages((prev) => [
        ...prev,
        {
          id: 'err-' + Date.now(),
          role: 'assistant',
          text: 'No fue posible conectar con el servidor del asistente. Por favor revisa tu conexión a internet e intenta nuevamente.',
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          error: true,
        },
      ]);
    } finally {
      setIsLoading(false);
      setTimeout(scrollToBottom, 100);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const formatSeconds = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const remainingSec = sec % 60;
    return `${mins}:${remainingSec < 10 ? '0' : ''}${remainingSec}`;
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 z-40 bg-slate-900/60 backdrop-blur-xs transition-opacity"
          />

          {/* Drawer Panel */}
          <motion.div
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 26, stiffness: 260 }}
            className="fixed inset-y-0 right-0 z-50 w-full sm:max-w-md bg-white dark:bg-slate-900 shadow-2xl flex flex-col border-l border-gray-100 dark:border-slate-800"
          >
            {/* Header */}
            <div className="p-4 sm:p-5 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm sticky top-0 z-10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center text-white shadow-md shadow-emerald-500/20">
                  <Sparkles size={20} className="animate-pulse" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5 text-base">
                    Asistente Inteligente
                    <span className="text-[10px] font-extrabold uppercase px-1.5 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                      Gemini
                    </span>
                  </h3>
                  <p className="text-xs text-gray-400 dark:text-slate-400 font-medium">
                    Saldo disponible: <span className="font-bold text-[#10b981]">{context.availableBalance}</span>
                  </p>
                </div>
              </div>

              <button
                onClick={onClose}
                className="p-2 text-gray-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-xl transition-all cursor-pointer"
                title="Cerrar asistente"
              >
                <X size={20} />
              </button>
            </div>

            {/* Financial Context Pill Bar */}
            <div className="px-4 py-2.5 bg-gray-50 dark:bg-slate-800/50 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 font-medium overflow-x-auto gap-2">
              <span className="shrink-0 flex items-center gap-1">
                <Calendar size={13} className="text-emerald-500" />
                Hoy: <strong>{context.today}</strong>
              </span>
              <span className="shrink-0">
                Presupuesto: <strong>{context.monthlyBudget}</strong>
              </span>
              <span className="shrink-0">
                Gastado: <strong>{context.totalSpent}</strong>
              </span>
            </div>

            {/* Chat Messages Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    <div className="flex items-end gap-2 max-w-[88%]">
                      {!isUser && (
                        <div className="w-7 h-7 rounded-lg bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 mb-1">
                          <Bot size={16} />
                        </div>
                      )}

                      <div
                        className={`rounded-2xl p-3.5 sm:p-4 text-sm leading-relaxed shadow-xs ${
                          isUser
                            ? 'bg-[#10b981] text-white rounded-br-xs'
                            : msg.error
                            ? 'bg-red-50 dark:bg-red-950/40 text-red-800 dark:text-red-200 border border-red-200 dark:border-red-900/60 rounded-bl-xs'
                            : 'bg-gray-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 rounded-bl-xs'
                        }`}
                      >
                        {/* Image or audio attachment thumbnail in user bubble */}
                        {msg.attachment && (
                          <div className="mb-2">
                            {msg.attachment.type === 'image' && msg.attachment.previewUrl && (
                              <img
                                src={msg.attachment.previewUrl}
                                alt="Adjunto"
                                className="max-h-48 rounded-xl object-cover border border-white/20 mb-1 shadow-sm"
                              />
                            )}
                            {msg.attachment.type === 'audio' && (
                              <div className="flex items-center gap-2 p-2 bg-black/10 rounded-xl text-xs font-semibold">
                                <FileAudio size={16} />
                                <span>{msg.attachment.name || 'Nota de voz enviada'}</span>
                              </div>
                            )}
                          </div>
                        )}

                        <p className="whitespace-pre-wrap">{msg.text}</p>

                        {/* Green Checkmark Confirmation Card for registerExpense */}
                        {msg.registeredExpense && (
                          <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="mt-3 p-3.5 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/80 rounded-xl text-slate-800 dark:text-emerald-100 space-y-1.5 shadow-xs"
                          >
                            <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold text-xs uppercase tracking-wide">
                              <CheckCircle2 size={16} />
                              Gasto registrado en tu cuenta
                            </div>
                            <div className="text-base font-extrabold text-slate-900 dark:text-white">
                              {formatCOP(msg.registeredExpense.amount)}
                            </div>
                            <div className="text-xs text-slate-600 dark:text-slate-300 font-medium flex items-center justify-between pt-1 border-t border-emerald-200/50 dark:border-emerald-800/50">
                              <span className="truncate max-w-[150px]">
                                {msg.registeredExpense.description}
                              </span>
                              <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-900/60 font-semibold text-[11px] text-emerald-700 dark:text-emerald-300">
                                {msg.registeredExpense.category}
                              </span>
                            </div>
                            <div className="text-[10px] text-gray-500 dark:text-slate-400">
                              Fecha: {msg.registeredExpense.date}
                            </div>
                          </motion.div>
                        )}
                      </div>

                      {isUser && (
                        <div className="w-7 h-7 rounded-lg bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 flex items-center justify-center shrink-0 mb-1">
                          <User size={16} />
                        </div>
                      )}
                    </div>

                    <span className="text-[10px] text-gray-400 dark:text-slate-500 mt-1 px-9 font-medium">
                      {msg.timestamp}
                    </span>
                  </div>
                );
              })}

              {/* Typing dots indicator */}
              {isLoading && (
                <div className="flex items-end gap-2 max-w-[85%]">
                  <div className="w-7 h-7 rounded-lg bg-emerald-500/10 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 mb-1">
                    <Bot size={16} />
                  </div>
                  <div className="bg-gray-100 dark:bg-slate-800 rounded-2xl rounded-bl-xs p-3.5 shadow-xs flex items-center gap-2">
                    <span className="text-xs text-gray-500 dark:text-slate-400 font-medium">
                      El asistente está analizando
                    </span>
                    <div className="flex items-center gap-1">
                      <motion.span
                        animate={{ y: [0, -5, 0] }}
                        transition={{ repeat: Infinity, duration: 0.6, delay: 0 }}
                        className="w-1.5 h-1.5 bg-emerald-500 rounded-full"
                      />
                      <motion.span
                        animate={{ y: [0, -5, 0] }}
                        transition={{ repeat: Infinity, duration: 0.6, delay: 0.2 }}
                        className="w-1.5 h-1.5 bg-emerald-500 rounded-full"
                      />
                      <motion.span
                        animate={{ y: [0, -5, 0] }}
                        transition={{ repeat: Infinity, duration: 0.6, delay: 0.4 }}
                        className="w-1.5 h-1.5 bg-emerald-500 rounded-full"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Pending Attachment Preview Bar */}
            {selectedAttachment && (
              <div className="p-3 bg-gray-50 dark:bg-slate-800/80 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  {selectedAttachment.type === 'image' && selectedAttachment.previewUrl ? (
                    <img
                      src={selectedAttachment.previewUrl}
                      alt="Miniatura"
                      className="w-12 h-12 object-cover rounded-lg border border-gray-200 dark:border-slate-700"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-lg bg-emerald-500/20 text-emerald-600 flex items-center justify-center">
                      <FileAudio size={22} />
                    </div>
                  )}
                  <div>
                    <p className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate max-w-[200px]">
                      {selectedAttachment.fileName || 'Archivo adjunto'}
                    </p>
                    <p className="text-[11px] text-gray-400">
                      {selectedAttachment.type === 'image' ? 'Factura / Ticket listo para enviar' : 'Nota de voz lista para enviar'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedAttachment(null)}
                  className="p-1.5 text-gray-400 hover:text-red-500 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors"
                  title="Eliminar adjunto"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            )}

            {/* Audio Recording Active Overlay */}
            {isRecording && (
              <div className="p-4 bg-red-50 dark:bg-red-950/50 border-t border-red-200 dark:border-red-900/60 flex items-center justify-between animate-pulse">
                <div className="flex items-center gap-3">
                  <div className="w-3.5 h-3.5 rounded-full bg-red-600 animate-ping" />
                  <div>
                    <p className="text-xs font-bold text-red-700 dark:text-red-300">
                      Grabando nota de voz... ({formatSeconds(recordingSeconds)})
                    </p>
                    <p className="text-[11px] text-red-600/80 dark:text-red-400">
                      Describe tu gasto claramente (monto, fecha, motivo).
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCancelRecording}
                    className="p-2 text-red-600 hover:bg-red-100 dark:hover:bg-red-900/40 rounded-xl font-bold text-xs cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleStopRecording}
                    className="px-3.5 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-xl font-bold text-xs flex items-center gap-1.5 shadow-sm cursor-pointer"
                  >
                    <Square size={14} />
                    Finalizar
                  </button>
                </div>
              </div>
            )}

            {/* Hidden File and Camera Inputs */}
            <input
              type="file"
              ref={fileInputRef}
              accept="image/png,image/jpeg,image/webp,audio/*"
              className="hidden"
              onChange={handleFileChange}
            />
            <input
              type="file"
              ref={cameraInputRef}
              accept="image/*"
              capture="environment"
              className="hidden"
              onChange={handleFileChange}
            />

            {/* Input Bar */}
            <div className="p-3 sm:p-4 border-t border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-900">
              <div className="flex items-center gap-2 bg-gray-100 dark:bg-slate-800 rounded-2xl p-1.5 border border-transparent focus-within:border-emerald-500 dark:focus-within:border-emerald-500 transition-all">
                {/* Image / Attachment Button */}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isLoading || isRecording}
                  className="p-2 text-gray-500 hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400 rounded-xl hover:bg-white dark:hover:bg-slate-700 transition-all disabled:opacity-40 cursor-pointer"
                  title="Subir ticket o nota de voz"
                >
                  <Paperclip size={18} />
                </button>

                {/* Camera Snapshot Button */}
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  disabled={isLoading || isRecording}
                  className="p-2 text-gray-500 hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400 rounded-xl hover:bg-white dark:hover:bg-slate-700 transition-all disabled:opacity-40 cursor-pointer hidden xs:flex"
                  title="Tomar foto con la cámara"
                >
                  <Camera size={18} />
                </button>

                {/* Voice Note Button */}
                <button
                  type="button"
                  onClick={handleStartRecording}
                  disabled={isLoading || isRecording}
                  className="p-2 text-gray-500 hover:text-emerald-600 dark:text-slate-400 dark:hover:text-emerald-400 rounded-xl hover:bg-white dark:hover:bg-slate-700 transition-all disabled:opacity-40 cursor-pointer"
                  title="Grabar nota de voz"
                >
                  <Mic size={18} />
                </button>

                {/* Text input */}
                <input
                  ref={textInputRef}
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={
                    selectedAttachment
                      ? 'Escribe un mensaje o presiona enviar...'
                      : 'Escribe un gasto o consulta...'
                  }
                  disabled={isLoading || isRecording}
                  className="flex-1 bg-transparent border-none outline-hidden text-sm text-slate-800 dark:text-slate-100 placeholder-gray-400 dark:placeholder-slate-500 px-2 py-1"
                />

                {/* Send Button */}
                <button
                  type="button"
                  onClick={handleSendMessage}
                  disabled={isLoading || isRecording || (!inputMessage.trim() && !selectedAttachment)}
                  className="p-2.5 bg-[#10b981] hover:bg-[#0d9488] text-white rounded-xl transition-all disabled:opacity-40 disabled:hover:bg-[#10b981] shadow-md shadow-emerald-500/20 cursor-pointer shrink-0"
                  title="Enviar"
                >
                  <Send size={16} />
                </button>
              </div>

              <div className="flex items-center justify-between mt-2 px-1 text-[11px] text-gray-400 dark:text-slate-500">
                <span>🎤 Voz &nbsp;•&nbsp; 📸 Tickets &nbsp;•&nbsp; 💬 Lenguaje natural</span>
                <span>Enter para enviar</span>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
