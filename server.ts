/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express, { Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import path from 'path';
import { GoogleGenAI, FunctionDeclaration, Type } from '@google/genai';

dotenv.config();

const app = express();
const port = parseInt(process.env.PORT || '3000', 10);
const host = '0.0.0.0';

// Support large payloads for images and voice notes
app.use(express.json({ limit: '30mb' }));
app.use(express.urlencoded({ extended: true, limit: '30mb' }));

// Initialize GoogleGenAI SDK with server-side User-Agent
const apiKey = process.env.GEMINI_API_KEY || '';
const ai = new GoogleGenAI({
  apiKey,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Priority list of cascade fallback models as specified in requirements & active API catalog
const CASCADE_MODELS = [
  'gemini-3.5-flash',
  'gemini-3.5-flash-lite',
  'gemini-3.8-flash',
  'gemini-4-hydrogen',
  'gemini-flash-latest',
  'gemini-3.1-flash-lite',
  'gemini-2.5-flash',
  'gemini-2.0-flash',
];

// Strict registerExpense function declaration
const registerExpenseFunctionDeclaration: FunctionDeclaration = {
  name: 'registerExpense',
  description: 'Registra un gasto en el presupuesto del usuario cuando se cuenta con la información confirmada o clara.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      amount: {
        type: Type.NUMBER,
        description: 'Monto o valor numérico del gasto (positivo, mayor que cero).',
      },
      date: {
        type: Type.STRING,
        description: 'Fecha en que ocurrió el gasto en formato YYYY-MM-DD.',
      },
      description: {
        type: Type.STRING,
        description: 'Descripción detallada o motivo del gasto (ej. Almuerzo, Uber, Compra en supermercado).',
      },
      category: {
        type: Type.STRING,
        description: 'Categoría correspondiente del gasto. Debe ser estrictamente una de: Alimentación, Transporte, Servicios públicos, Ropa y compras, Entretenimiento, Otro.',
      },
    },
    required: ['amount', 'date', 'description', 'category'],
  },
};

// Check if an error code represents an upstream fallback candidate (429 quota, 503 high demand, 404 not found)
function isFallbackError(error: any): boolean {
  if (!error) return false;
  const status = error.status || error.statusCode || error.code;
  const msg = (error.message || '').toLowerCase();

  if (status === 429 || status === 503 || status === 404 || status === 500) return true;
  if (msg.includes('429') || msg.includes('quota') || msg.includes('resource_exhausted')) return true;
  if (msg.includes('503') || msg.includes('overloaded') || msg.includes('unavailable') || msg.includes('high demand')) return true;
  if (msg.includes('404') || msg.includes('not found') || msg.includes('not supported')) return true;

  return false;
}

// Assistant chat API route with cascading model fallback and multimodal support
app.post('/api/assistant/chat', async (req: Request, res: Response): Promise<void> => {
  const { message, history, attachment, context } = req.body;

  if (!apiKey) {
    res.status(500).json({
      error: 'missing_api_key',
      message: 'GEMINI_API_KEY no está configurada en el servidor. Por favor verifica los secretos en AI Studio.',
    });
    return;
  }

  // Construct dynamic system instructions
  const userName = context?.userName || 'Usuario';
  const todayDate = context?.today || new Date().toISOString().split('T')[0];
  const monthlyBudget = context?.monthlyBudget || '$0 COP';
  const availableBalance = context?.availableBalance || '$0 COP';
  const totalSpent = context?.totalSpent || '$0 COP';

  const systemInstruction = `Eres el Asistente Inteligente de finanzas de la aplicación "Mi Presupuesto" (AhorraSmart).
Tu objetivo es ayudar a ${userName} a gestionar sus finanzas personales, responder consultas sobre su presupuesto y registrar gastos mediante texto, imágenes (facturas, recibos, tickets) y notas de voz.

CONTEXTO FINANCIERO DINÁMICO EN TIEMPO REAL:
- Fecha actual de hoy: ${todayDate}
- Nombre del usuario: ${userName}
- Presupuesto mensual asignado: ${monthlyBudget}
- Total gastado hasta la fecha: ${totalSpent}
- Saldo disponible actual: ${availableBalance}
- Categorías válidas en la aplicación: "Alimentación", "Transporte", "Servicios públicos", "Ropa y compras", "Entretenimiento", "Otro".

INSTRUCCIONES PRINCIPALES:
1. Sé amable, breve, conciso y experto en finanzas personales.
2. REGISTRO DE GASTOS:
   - Cuando el usuario indique un gasto en lenguaje natural (ej. "Gasté 50000 en comida hoy", "Anota 35000 de gasolina"), utiliza SIEMPRE la herramienta \`registerExpense\` con los parámetros correspondientes.
   - Si no indica la fecha, utiliza la fecha actual (${todayDate}).
   - Asigna siempre la categoría más precisa entre las válidas.
   - Al confirmar el registro de un gasto, dirígete SIEMPRE a ${userName} por su nombre. Ejemplo: "¡Listo, ${userName}! He guardado tu gasto de $50.000 en la categoría Alimentación."
3. ARCHIVOS (IMÁGENES Y AUDIOS):
   - Si el usuario adjunta una imagen o audio que NO tenga relación con tickets, recibos, facturas, comprobantes de pago o gastos de finanzas personales, debes responder exactamente:
     "Lo siento, no puedo procesar este archivo porque no está relacionado con el registro de gastos o las finanzas de Mi Presupuesto. Puedes enviarme un ticket, recibo, comprobante de compra o una nota de voz describiendo un gasto."
   - Si el ticket o audio es de un gasto pero los datos son borrosos, incompletos o ambiguos (por ejemplo, no se distingue el monto o la fecha), NO inventes información. Solicita la aclaración correspondiente a ${userName} antes de registrarlo.
   - Si la información en la imagen o audio es nítida y clara, extrae el monto, fecha y descripción, determina la categoría e invoca \`registerExpense\`.
4. CONSULTAS DE COMPRAS Y PRESUPUESTO:
   - Si ${userName} te consulta si puede comprar algo (ej. "¿Me alcanza para una cena de 80.000?"), compara el valor contra el saldo disponible (${availableBalance}), infórmale si le alcanza o cómo afectaría su presupuesto restante, pero NO digas que la compra ya se hizo y NO ejecutes \`registerExpense\` a menos que confirme que ya la gastó y desea registrarla.
5. NO afirmes que un gasto fue registrado a menos que invoques la función \`registerExpense\`.`;

  // Prepare contents array
  const contents: any[] = [];

  // Add conversation history if provided
  if (Array.isArray(history)) {
    for (const h of history) {
      if (h.role && h.text) {
        contents.push({
          role: h.role === 'assistant' || h.role === 'model' ? 'model' : 'user',
          parts: [{ text: h.text }],
        });
      }
    }
  }

  // Current turn parts
  const currentParts: any[] = [];

  // Include media attachment if provided
  if (attachment && attachment.base64Data && attachment.mimeType) {
    currentParts.push({
      inlineData: {
        mimeType: attachment.mimeType,
        data: attachment.base64Data,
      },
    });
  }

  // Include user text message
  if (message && message.trim()) {
    currentParts.push({ text: message.trim() });
  } else if (attachment) {
    currentParts.push({
      text: attachment.type === 'audio' 
        ? 'Por favor escucha esta nota de voz sobre un gasto y procesa la información para registrarla en mi presupuesto si corresponde.' 
        : 'Por favor analiza este comprobante o recibo de gasto y procesa la información para registrarla en mi presupuesto si corresponde.',
    });
  }

  contents.push({
    role: 'user',
    parts: currentParts,
  });

  // Cascade fallback execution
  let lastError: any = null;
  let successResponse: any = null;
  let modelUsed = '';

  const fallbackAttempts: Array<{ model: string; status: any; message: string }> = [];

  for (const model of CASCADE_MODELS) {
    try {
      console.log(`[Assistant] Trying model: ${model}...`);
      const response = await ai.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction,
          tools: [{ functionDeclarations: [registerExpenseFunctionDeclaration] }],
        },
      });

      successResponse = response;
      modelUsed = model;
      console.log(`[Assistant] Model ${model} succeeded.`);
      break;
    } catch (err: any) {
      lastError = err;
      const status = err.status || err.statusCode || err.code || 'N/A';
      fallbackAttempts.push({ model, status, message: err.message || String(err) });
      console.warn(`[Assistant Fallback] Model ${model} failed (Status: ${status}, Message: ${err.message}). Trying next fallback...`);

      if (!isFallbackError(err)) {
        // If it's an unrecoverable error like bad request syntax, break early
        break;
      }
    }
  }

  if (!successResponse) {
    console.error('[Assistant] All fallback models exhausted. Last error:', lastError);
    const errStatus = lastError?.status || lastError?.statusCode || 500;
    const errMsg = (lastError?.message || '').toLowerCase();

    if (errStatus === 429 || errMsg.includes('429') || errMsg.includes('quota') || errMsg.includes('resource_exhausted')) {
      res.status(429).json({
        error: 'quota_exhausted',
        message: 'He alcanzado mi límite de mensajes por ahora. Intenta de nuevo más tarde.',
        technicalDetails: { lastError: lastError?.message, fallbackAttempts },
      });
      return;
    }

    if (errStatus === 503 || errMsg.includes('503') || errMsg.includes('overloaded') || errMsg.includes('unavailable')) {
      res.status(503).json({
        error: 'high_demand',
        message: 'El asistente está muy solicitado en este momento. Por favor, intenta de nuevo en un minuto.',
        technicalDetails: { lastError: lastError?.message, fallbackAttempts },
      });
      return;
    }

    res.status(500).json({
      error: 'general_error',
      message: lastError?.message || 'Error general en el servidor al consultar los modelos de Gemini.',
      technicalDetails: { lastError: lastError?.message, fallbackAttempts },
    });
    return;
  }

  // Robust parsing: inspect response.candidates[0].content.parts manually
  let extractedText = '';
  const extractedFunctionCalls: Array<{ name: string; args: Record<string, any> }> = [];

  const candidate = successResponse.candidates?.[0];
  const parts = candidate?.content?.parts || [];

  for (const part of parts) {
    if (part.text) {
      extractedText += part.text;
    }
    if (part.functionCall) {
      extractedFunctionCalls.push({
        name: part.functionCall.name,
        args: part.functionCall.args || {},
      });
    }
  }

  // Fallback to response.functionCalls if SDK parsed it directly
  if (extractedFunctionCalls.length === 0 && successResponse.functionCalls && successResponse.functionCalls.length > 0) {
    for (const fc of successResponse.functionCalls) {
      extractedFunctionCalls.push({
        name: fc.name,
        args: (fc.args as Record<string, any>) || {},
      });
    }
  }

  // Fallback to response.text if parts had no text
  if (!extractedText && successResponse.text) {
    extractedText = successResponse.text;
  }

  res.json({
    text: extractedText,
    functionCalls: extractedFunctionCalls,
    modelUsed,
  });
});

// Setup Vite development server or static serving in production
async function startServer() {
  const isProduction = process.env.NODE_ENV === 'production';

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(port, host, () => {
    console.log(`[Server] Mi Presupuesto running on http://${host}:${port} (${isProduction ? 'production' : 'development'})`);
  });
}

startServer().catch((err) => {
  console.error('[Server] Fatal startup error:', err);
  process.exit(1);
});
