import type {
  LevelConfig,
  MentalTrick,
  ModeConfig,
  OperationConfig,
  OperationId,
  Problem,
} from '../types';

export const LEVELS: LevelConfig[] = [
  {
    id: '1',
    name: 'Лёгкий',
    desc: '1–20 +/−, 2–9 ×',
    addSub: [1, 20],
    mulDiv: [2, 9],
    sq: [2, 10],
    pctBase: [20, 200],
    pctList: [10, 25, 50],
    defaultOps: ['add', 'sub', 'mul'],
  },
  {
    id: '2',
    name: 'Средний',
    desc: '10–100 +/−, 3–12 ×/÷',
    addSub: [10, 100],
    mulDiv: [3, 12],
    sq: [5, 18],
    pctBase: [40, 400],
    pctList: [10, 20, 25, 50, 75],
    defaultOps: ['add', 'sub', 'mul', 'div'],
  },
  {
    id: '3',
    name: 'Сложный',
    desc: '50–500 +/−, 6–20 ×/÷, квадраты',
    addSub: [50, 500],
    mulDiv: [6, 20],
    sq: [11, 25],
    pctBase: [100, 800],
    pctList: [5, 10, 15, 20, 25, 30, 40, 75],
    defaultOps: ['add', 'sub', 'mul', 'div', 'sq'],
  },
  {
    id: '4',
    name: 'Хардкор',
    desc: '100–1000 +/−, 11–30 ×/÷, x², √, %',
    addSub: [100, 1000],
    mulDiv: [11, 30],
    sq: [15, 40],
    pctBase: [200, 1200],
    pctList: [5, 12, 15, 20, 25, 35, 40, 60, 75, 80],
    defaultOps: ['add', 'sub', 'mul', 'div', 'sq', 'sqrt', 'pct'],
  },
];

export const OPERATIONS: OperationConfig[] = [
  {id: 'add', sym: '+', label: 'Сложение'},
  {id: 'sub', sym: '−', label: 'Вычитание'},
  {id: 'mul', sym: '×', label: 'Умножение'},
  {id: 'div', sym: '÷', label: 'Деление'},
  {id: 'sq', sym: 'x²', label: 'Квадраты'},
  {id: 'sqrt', sym: '√', label: 'Корни'},
  {id: 'pct', sym: '%', label: 'Проценты'},
];

export const MODES: ModeConfig[] = [
  {id: '10', type: 'count', value: 10, label: '10 задач'},
  {id: '20', type: 'count', value: 20, label: '20 задач'},
  {id: '30', type: 'count', value: 30, label: '30 задач'},
  {id: 'blitz60', type: 'blitz', value: 60, label: 'Блиц 60 с'},
];

export function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function randChoice<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function parseAnswer(raw: string): number {
  const clean = raw.replace(/\s+/g, '').replace(',', '.').trim();
  if (clean === '' || clean === '-' || clean === '+') return NaN;
  const val = Number(clean);
  return Number.isFinite(val) ? val : NaN;
}

export function buildExplanation(
  opId: OperationId,
  params: Record<string, number>,
  answer: number,
): string {
  switch (opId) {
    case 'add': {
      const {a, b} = params;
      const bTens = Math.floor(b / 10) * 10;
      const bOnes = b % 10;
      if (bTens === 0 || bOnes === 0) return `${a} + ${b} = ${answer}`;
      const mid = a + bTens;
      return `${a} + ${bTens} = ${mid}; ${mid} + ${bOnes} = ${answer}`;
    }
    case 'sub': {
      const {a, b} = params;
      const bTens = Math.floor(b / 10) * 10;
      const bOnes = b % 10;
      if (bTens === 0 || bOnes === 0) return `${a} − ${b} = ${answer}`;
      const mid = a - bTens;
      return `${a} − ${bTens} = ${mid}; ${mid} − ${bOnes} = ${answer}`;
    }
    case 'mul': {
      const {a, b} = params;
      if (b >= 10 && b % 10 !== 0) {
        const bt = Math.floor(b / 10) * 10;
        const bo = b % 10;
        return `${a} × ${bt} + ${a} × ${bo} = ${a * bt} + ${a * bo} = ${answer}`;
      }
      if (a >= 10 && a % 10 !== 0) {
        const at = Math.floor(a / 10) * 10;
        const ao = a % 10;
        return `${at} × ${b} + ${ao} × ${b} = ${at * b} + ${ao * b} = ${answer}`;
      }
      return `${a} × ${b} = ${answer}`;
    }
    case 'div': {
      const {a, b} = params;
      if (answer >= 10 && answer % 10 !== 0) {
        const qt = Math.floor(answer / 10) * 10;
        const qo = answer % 10;
        const part = b * qt;
        const rem = a - part;
        return `${b} × ${qt} = ${part}, остаток ${rem}; ${rem} ÷ ${b} = ${qo} → ${qt} + ${qo} = ${answer}`;
      }
      return `Проверка: ${b} × ${answer} = ${a}, значит ${a} ÷ ${b} = ${answer}`;
    }
    case 'sq': {
      const {a} = params;
      const base = Math.round(a / 10) * 10;
      const diff = a - base;
      if (base === 0 || diff === 0) return `${a} × ${a} = ${answer}`;
      const sign = diff > 0 ? '+' : '−';
      const absD = Math.abs(diff);
      return `(${base} ${sign} ${absD})² = ${base * base} ${sign} ${2 * base * absD} + ${absD * absD} = ${answer}`;
    }
    case 'sqrt': {
      const {a} = params;
      return `Ищем число, квадрат которого равен ${a}: ${answer} × ${answer} = ${a}`;
    }
    case 'pct': {
      const {pct, base} = params;
      if (pct === 50) return `50% — половина: ${base} ÷ 2 = ${answer}`;
      if (pct === 25) return `25% — четверть: ${base} ÷ 4 = ${answer}`;
      if (pct === 10) return `10% = ${base} ÷ 10 = ${answer}`;
      if (pct % 10 === 0) {
        return `10% от ${base} = ${base / 10}; умножаем на ${pct / 10} = ${answer}`;
      }
      return `1% от ${base} = ${base / 100}; умножаем на ${pct} = ${answer}`;
    }
  }
}

export function generateProblem(levelId: string, selectedOps: OperationId[]): Problem {
  const level = LEVELS.find((l) => l.id === levelId) ?? LEVELS[1];
  const ops: OperationId[] = selectedOps.length > 0 ? selectedOps : ['add'];
  const opId = randChoice(ops);
  const opMeta = OPERATIONS.find((o) => o.id === opId) ?? OPERATIONS[0];

  let text = '';
  let answer = 0;
  let params: Record<string, number> = {};

  switch (opId) {
    case 'add': {
      const a = randInt(level.addSub[0], level.addSub[1]);
      const b = randInt(level.addSub[0], level.addSub[1]);
      text = `${a} + ${b}`;
      answer = a + b;
      params = {a, b};
      break;
    }
    case 'sub': {
      let a = randInt(level.addSub[0], level.addSub[1]);
      let b = randInt(level.addSub[0], level.addSub[1]);
      if (a < b) {
        const t = a;
        a = b;
        b = t;
      }
      text = `${a} − ${b}`;
      answer = a - b;
      params = {a, b};
      break;
    }
    case 'mul': {
      const a = randInt(level.mulDiv[0], level.mulDiv[1]);
      const b = randInt(level.mulDiv[0], level.mulDiv[1]);
      text = `${a} × ${b}`;
      answer = a * b;
      params = {a, b};
      break;
    }
    case 'div': {
      const b = randInt(level.mulDiv[0], level.mulDiv[1]);
      const q = randInt(level.mulDiv[0], level.mulDiv[1]);
      const a = b * q;
      text = `${a} ÷ ${b}`;
      answer = q;
      params = {a, b};
      break;
    }
    case 'sq': {
      const a = randInt(level.sq[0], level.sq[1]);
      text = `${a}²`;
      answer = a * a;
      params = {a};
      break;
    }
    case 'sqrt': {
      const q = randInt(level.sq[0], level.sq[1]);
      const a = q * q;
      text = `√${a}`;
      answer = q;
      params = {a};
      break;
    }
    case 'pct': {
      const pct = randChoice(level.pctList);
      const step = 100 / gcd(pct, 100);
      const minM = Math.max(1, Math.ceil(level.pctBase[0] / step));
      const maxM = Math.max(minM, Math.floor(level.pctBase[1] / step));
      const base = randInt(minM, maxM) * step;
      text = `${pct}% от ${base}`;
      answer = (pct * base) / 100;
      params = {pct, base};
      break;
    }
  }

  return {
    text,
    answer,
    opId,
    opLabel: opMeta.label,
    explanation: buildExplanation(opId, params, answer),
  };
}

export const MENTAL_TRICKS: MentalTrick[] = [
  {
    id: 'add-round',
    opId: 'add',
    opLabel: 'Сложение',
    title: 'Округление до ближайшего десятка',
    formula: 'a + 29 = a + 30 − 1',
    steps: [
      'Если второе число заканчивается на 8 или 9, округлите его вверх.',
      'Сложите с круглым числом — это быстрее.',
      'Вычтите лишнее, которое добавили при округлении.',
    ],
    example: '64 + 38 → 64 + 40 = 104 → 104 − 2 = 102',
  },
  {
    id: 'add-left-right',
    opId: 'add',
    opLabel: 'Сложение',
    title: 'Сложение слева направо',
    formula: '47 + 36 = (47 + 30) + 6',
    steps: [
      'Разбивайте второе слагаемое на сотни, десятки и единицы.',
      'Прибавляйте крупные разряды первыми.',
      'В конце добавьте единицы.',
    ],
    example: '245 + 138 → 345 → 375 → 383',
  },
  {
    id: 'sub-jump',
    opId: 'sub',
    opLabel: 'Вычитание',
    title: 'Шаги до круглого числа',
    formula: 'a − b = сколько нужно прибавить к b до a',
    steps: [
      'Иногда проще шагать от меньшего числа к большему.',
      'Доведите меньшее число до ближайшей сотни или десятка.',
      'Сложите длины всех шагов.',
    ],
    example: '103 − 67 → (+3 до 70) + (+33 до 103) = 36',
  },
  {
    id: 'mul-11',
    opId: 'mul',
    opLabel: 'Умножение',
    title: 'Умножение двузначного на 11',
    formula: 'ab × 11 = a (a+b) b',
    steps: [
      'Раздвиньте цифры числа.',
      'Между ними впишите их сумму.',
      'Если сумма ≥ 10, единицу перенесите в старший разряд.',
    ],
    example: '45 × 11 → 4 (4+5) 5 = 495',
  },
  {
    id: 'mul-split',
    opId: 'mul',
    opLabel: 'Умножение',
    title: 'Разложение на десятки и единицы',
    formula: 'a × (b₁ + b₂) = a×b₁ + a×b₂',
    steps: [
      'Умножьте число сначала на десятки.',
      'Потом на единицы.',
      'Сложите два простых результата.',
    ],
    example: '16 × 14 → 16 × 10 + 16 × 4 = 160 + 64 = 224',
  },
  {
    id: 'mul-5',
    opId: 'mul',
    opLabel: 'Умножение',
    title: 'Умножение на 5 и на 25',
    formula: 'a × 5 = (a ÷ 2) × 10',
    steps: [
      'Чтобы умножить на 5 — разделите на 2 и допишите ноль.',
      'Чтобы умножить на 25 — разделите на 4 и умножьте на 100.',
    ],
    example: '48 × 25 → (48 ÷ 4) × 100 = 1200',
  },
  {
    id: 'div-split',
    opId: 'div',
    opLabel: 'Деление',
    title: 'Деление через удобную часть',
    formula: 'a ÷ b = (часть₁ ÷ b) + (остаток ÷ b)',
    steps: [
      'Найдите ближайшее круглое кратное делителя (например, b × 10 или b × 20).',
      'Вычтите его из делимого и разделите остаток.',
      'Сложите обе части частного.',
    ],
    example: '196 ÷ 7 → (140 ÷ 7) + (56 ÷ 7) = 20 + 8 = 28',
  },
  {
    id: 'sq-ending-5',
    opId: 'sq',
    opLabel: 'Квадраты',
    title: 'Квадрат числа, оканчивающегося на 5',
    formula: '(10n + 5)² = n(n+1) и 25 в конце',
    steps: [
      'Возьмите число десятков n.',
      'Умножьте n на следующее число (n + 1).',
      'Припишите справа 25.',
    ],
    example: '35² → 3 × 4 = 12 → 1225',
  },
  {
    id: 'sq-near',
    opId: 'sq',
    opLabel: 'Квадраты',
    title: 'Формула ближайшего десятка',
    formula: '(a ± d)² = a² ± 2ad + d²',
    steps: [
      'Выберите ближайшее круглое число (10, 20, 30…).',
      'Найдите квадрат круглого числа, прибавьте или вычтите удвоенное произведение.',
      'Всегда прибавьте квадрат разницы d².',
    ],
    example: '29² = (30 − 1)² = 900 − 60 + 1 = 841',
  },
  {
    id: 'sqrt-last',
    opId: 'sqrt',
    opLabel: 'Корни',
    title: 'Оценка десятка и последней цифры',
    formula: '√N → диапазон квадратов + хвост',
    steps: [
      'Определите между квадратами каких десятков лежит число (10²=100, 20²=400, 30²=900…).',
      'Посмотрите на последнюю цифру: 6 дают 4 и 6; 9 дают 3 и 7; 4 дают 2 и 8; 5 даёт 5.',
      'Выберите вариант ближе к ближайшему квадрату десятка.',
    ],
    example: '√1024 → между 30² (900) и 40² (1600), ближе к 30 → 32',
  },
  {
    id: 'pct-blocks',
    opId: 'pct',
    opLabel: 'Проценты',
    title: 'Конструктор из 10%, 5% и 1%',
    formula: '15% = 10% + 5%; 25% = ÷4; 50% = ÷2',
    steps: [
      'Чтобы найти 10% — сдвиньте запятую на один знак влево.',
      '5% — это половина от 10%.',
      'Собирайте нужный процент как конструктор (например, 35% = 3 × 10% + 5%).',
    ],
    example: '15% от 240 → 24 + 12 = 36',
  },
];
