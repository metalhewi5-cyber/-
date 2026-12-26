import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {GoogleGenAI} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const SYSTEM_INSTRUCTION =
  'Ты дружелюбный ИИ-репетитор по устному счёту. Отвечай максимально понятно, просто и дружелюбно только на русском языке. ' +
  'СТРОГО ЗАПРЕЩЕНО использовать LaTeX (никаких $, $$, \\times, \\div, \\frac, \\sqrt, \\{, \\}) и Markdown-разметку (никаких **, __, #, ```). ' +
  'Используй только обычный текст и простые понятные символы: ×, ÷, =, +, −, √, ², %. ' +
  'Объясняй короткими шагами, каждый шаг с новой строки. Если ученик просит похожий пример — дай один конкретный пример и его короткий разбор (или предложи сначала решить самому).';

interface ChatTurn {
  role: 'user' | 'model';
  text: string;
}

interface TutorContext {
  question: string;
  userAnswer: string | number;
  correctAnswer: string | number;
  explanation: string;
}

function getAiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {headers: {'User-Agent': 'aistudio-build'}},
  });
}

function cleanAiText(text: string): string {
  if (!text) return '';
  let s = text;
  s = s.replace(/\\frac\s*\{([^{}]+)\}\s*\{([^{}]+)\}/g, '($1 ÷ $2)');
  s = s.replace(/\\sqrt\s*\{([^{}]+)\}/g, '√($1)');
  s = s
    .replace(/\\times|\\cdot/g, '×')
    .replace(/\\div/g, '÷')
    .replace(/\\approx/g, '≈')
    .replace(/\\le(?:q)?/g, '≤')
    .replace(/\\ge(?:q)?/g, '≥')
    .replace(/\\ne(?:q)?/g, '≠');
  s = s
    .replace(/\$\$/g, '')
    .replace(/\$/g, '')
    .replace(/\\\[|\\\]/g, '')
    .replace(/\\\(|\\\)/g, '');
  s = s
    .replace(/\*\*/g, '')
    .replace(/__/g, '')
    .replace(/`/g, '')
    .replace(/^\s*#{1,6}\s+/gm, '');
  s = s.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n');
  return s.trim();
}

function buildConversationInput(history: ChatTurn[], context: TutorContext | null): string {
  const parts: string[] = [];

  if (context) {
    parts.push(
      [
        'Контекст ошибки ученика:',
        `Пример: ${context.question}`,
        `Ответ ученика: ${context.userAnswer}`,
        `Правильный ответ: ${context.correctAnswer}`,
        `Краткое объяснение: ${context.explanation}`,
      ].join('\n'),
    );
  }

  if (history.length === 1) {
    parts.push(`Вопрос ученика: ${history[0].text}`);
  } else {
    parts.push(
      'Диалог с учеником:\n' +
        history
          .map((turn) => `${turn.role === 'user' ? 'Ученик' : 'Репетитор'}: ${turn.text}`)
          .join('\n\n'),
    );
    parts.push('Ответь на последнее сообщение ученика.');
  }

  return parts.join('\n\n');
}

function extractStatus(err: unknown): number {
  if (typeof err === 'object' && err !== null) {
    const maybe = err as {status?: number; code?: number; statusCode?: number};
    if (typeof maybe.status === 'number') return maybe.status;
    if (typeof maybe.statusCode === 'number') return maybe.statusCode;
    if (typeof maybe.code === 'number' && maybe.code >= 400 && maybe.code < 600) return maybe.code;
  }
  return 500;
}

async function createApp() {
  const app = express();
  app.use(express.json({limit: '1mb'}));

  app.get('/api/health', (_req, res) => {
    res.json({ok: true});
  });

  app.post('/api/tutor', async (req, res) => {
    try {
      const ai = getAiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'ИИ-репетитор сейчас не настроен: проверьте ключ GEMINI_API_KEY в разделе Settings > Secrets.',
        });
        return;
      }

      const body = req.body as {
        messages?: unknown;
        context?: unknown;
      };

      const rawMessages = Array.isArray(body?.messages) ? body.messages : [];
      const history: ChatTurn[] = rawMessages
        .filter(
          (m): m is ChatTurn =>
            typeof m === 'object' &&
            m !== null &&
            ((m as ChatTurn).role === 'user' || (m as ChatTurn).role === 'model') &&
            typeof (m as ChatTurn).text === 'string' &&
            (m as ChatTurn).text.trim().length > 0,
        )
        .slice(-12)
        .map((m) => ({role: m.role, text: m.text.trim().slice(0, 1500)}));

      if (history.length === 0 || history[history.length - 1].role !== 'user') {
        res.status(400).json({error: 'Введите вопрос для ИИ-репетитора.'});
        return;
      }

      let context: TutorContext | null = null;
      if (typeof body?.context === 'object' && body.context !== null) {
        const ctx = body.context as Record<string, unknown>;
        if (typeof ctx.question === 'string' && ctx.question.trim().length > 0) {
          context = {
            question: ctx.question.slice(0, 200),
            userAnswer: String(ctx.userAnswer ?? '').slice(0, 60),
            correctAnswer: String(ctx.correctAnswer ?? '').slice(0, 60),
            explanation: String(ctx.explanation ?? '').slice(0, 400),
          };
        }
      }

      const promptInput = buildConversationInput(history, context);

      let lastError: unknown = null;
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const interaction = await ai.interactions.create({
            model: 'gemini-helium',
            input: promptInput,
            system_instruction: SYSTEM_INSTRUCTION,
            generation_config: {
              thinking_level: 'low',
            },
            store: false,
          });

          const rawReply = interaction.output_text ?? '';
          const reply = cleanAiText(rawReply);

          if (!reply) {
            res.status(502).json({error: 'Не удалось получить текст ответа от репетитора.'});
            return;
          }

          res.json({reply});
          return;
        } catch (err) {
          lastError = err;
          const status = extractStatus(err);
          if (attempt === 0 && (status >= 500 || status === 503)) {
            await new Promise((resolve) => setTimeout(resolve, 600));
            continue;
          }
          break;
        }
      }

      const status = extractStatus(lastError);
      if (status === 400 || status === 403) {
        res.status(status).json({
          error:
            'Не удалось авторизовать запрос к ИИ-репетитору. Проверьте ключ API в Settings > Secrets.',
        });
        return;
      }
      if (status === 429) {
        res.status(429).json({
          error:
            'Превышен лимит запросов к ИИ-репетитору. Попробуйте чуть позже или продолжите тренировку.',
        });
        return;
      }

      res.status(502).json({
        error: 'ИИ-репетитор временно недоступен. Попробуйте ещё раз через несколько секунд.',
      });
    } catch (err) {
      console.error('Tutor route error:', err);
      res.status(500).json({error: 'Внутренняя ошибка сервера при обращении к репетитору.'});
    }
  });

  if (!isProduction) {
    // Prevent Vite from loading the HMR WebSocket client in Express middleware mode
    // (vite.config.ts checks process.env.DISABLE_HMR !== 'true').
    process.env.DISABLE_HMR = 'true';
    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript').send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  }
  style.textContent = content;
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function injectQuery(url) {
  return url;
}
export function createHotContext() {
  const noop = () => {};
  return {
    data: {},
    accept: noop,
    acceptExports: noop,
    dispose: noop,
    prune: noop,
    invalidate: noop,
    on: noop,
    off: noop,
    send: noop,
  };
}
export class ErrorOverlay extends HTMLElement {}
`);
    });
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true, hmr: false, ws: false, watch: null},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
