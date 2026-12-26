export type OperationId = 'add' | 'sub' | 'mul' | 'div' | 'sq' | 'sqrt' | 'pct';

export type ModeType = 'count' | 'blitz';

export type TabId = 'train' | 'history' | 'tricks';

export interface LevelConfig {
  id: string;
  name: string;
  desc: string;
  addSub: [number, number];
  mulDiv: [number, number];
  sq: [number, number];
  pctBase: [number, number];
  pctList: number[];
  defaultOps: OperationId[];
}

export interface OperationConfig {
  id: OperationId;
  sym: string;
  label: string;
}

export interface ModeConfig {
  id: string;
  type: ModeType;
  value: number;
  label: string;
}

export interface Problem {
  text: string;
  answer: number;
  opId: OperationId;
  opLabel: string;
  explanation: string;
}

export interface MistakeRecord {
  question: string;
  userAnswer: number;
  correctAnswer: number;
  explanation: string;
  opId?: OperationId;
  opLabel?: string;
}

export interface SessionRecord {
  id: string;
  timestamp: number;
  levelId: string;
  levelName: string;
  modeId: string;
  modeLabel: string;
  ops: OperationId[];
  answered: number;
  correct: number;
  accuracy: number;
  bestStreak: number;
  totalTimeSec: number;
  avgTimeSec: number;
  mistakes: MistakeRecord[];
}

export interface TrainerSettings {
  levelId: string;
  selectedOps: OperationId[];
  modeId: string;
  explainOnError: boolean;
  pauseBlitzOnExplain: boolean;
  showNumpad: boolean;
}

export interface TutorMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  isError?: boolean;
}

export interface MentalTrick {
  id: string;
  opId: OperationId;
  opLabel: string;
  title: string;
  formula: string;
  steps: string[];
  example: string;
}
