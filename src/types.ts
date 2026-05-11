
export type SuspectId = 'lexi' | 'ethan' | 'olivia';
export type EvidenceId = string;

export interface Suspect {
  id: SuspectId;
  name: string;
  role: string;
  description: string;
  portraitUrl: string;
  suspicionLevel: number; // 0 to 100
  status: 'unknown' | 'suspected' | 'interrogated' | 'cleared';
}

export interface Evidence {
  id: EvidenceId;
  title: string;
  description: string;
  imageUrl?: string;
  type: 'document' | 'object' | 'digital' | 'forensic';
  discovered: boolean;
  discoveryMethod: 'search' | 'interrogation' | 'ai_analysis';
  timestamp: string;
  requiredCode?: string;
}

export interface CaseStatus {
  chapter: number;
  currentDay: number;
  tension: number; // 0 to 100
  solved: boolean;
}

export interface Hypothesis {
  id: string;
  content: string;
  validated: boolean;
  score: number; // 0 to 100 based on semantic match
  feedback?: string;
  timestamp: string;
}

export interface GameState {
  caseStatus: CaseStatus;
  suspects: Suspect[];
  evidence: Evidence[];
  rational: Hypothesis[];
  discoveredCodes: string[];
  history: {
    role: 'user' | 'assistant';
    content: string;
    timestamp: string;
  }[];
}
