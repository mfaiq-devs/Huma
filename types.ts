
export enum AppMode {
  LEARN = 'LEARN',
  PATIENT = 'PATIENT'
}

export interface Message {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: Date;
  isSystem?: boolean;
}

export interface EvaluationReport {
  strengths: string[];
  weaknesses: string[];
  communicationRating: number;
  medicalAccuracyRating: number;
  overallFeedback: string;
  recommendations?: string;
}

export interface SimulationResult {
  id: string;
  studentName: string;
  regNumber: string;
  academicYear: string;
  date: string;
  report: EvaluationReport;
}

export interface ChatSession {
  mode: AppMode;
  messages: Message[];
}

export interface SavedData {
  doctorMessages: Message[];
  patientMessages: Message[];
}
