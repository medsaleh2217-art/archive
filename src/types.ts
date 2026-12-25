export type UiLang = 'ar' | 'fr';

export type MaterialCategory = 'cours' | 'td' | 'devoir' | 'examen';

export type MaterialFileType = 'markdown' | 'code' | 'text' | 'pdf' | 'image';

export type ProgrammingLang =
  | 'python'
  | 'java'
  | 'javascript'
  | 'sql'
  | 'bash'
  | 'c'
  | 'logic'
  | 'text';

export type MaterialVisibility = 'cohort' | 'private';

export type MaterialStatus = 'approved' | 'pending' | 'rejected';

export type ModuleGroupCode = 'C14L231' | 'C14L232' | 'C14L233' | 'C14L234';

export interface AuthUserSummary {
  uid: string;
  email: string;
  displayName: string;
  emailVerified: boolean;
  isAdmin: boolean;
  providerIds: string[];
}

export type AccessRequestStatus = 'pending' | 'approved' | 'rejected';

export interface AccessRequestRecord {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  status: AccessRequestStatus;
  requestedAtMs: number;
  updatedAtMs: number;
  reviewedBy?: string;
  reviewedAtMs?: number;
}

export interface ModuleLogoRecord {
  moduleId: string;
  dataUrl: string;
  mimeType: string;
  updatedAtMs?: number;
}

export interface AcademicModule {
  id: string;
  moduleGroup: ModuleGroupCode;
  moduleGroupTitleFr: string;
  credits: string;
  code: string;
  titleFr: string;
  semesterFr: string;
  programmingLang: ProgrammingLang;
  descriptionFr: string;
  topicsFr: string[];
}

export interface CohortMaterial {
  id: string;
  moduleId: string;
  title: string;
  category: MaterialCategory;
  cohortYear: string;
  fileType: MaterialFileType;
  fileName: string;
  content: string;
  pdfUrl?: string;
  fileSizeBytes?: number;
  pageCount?: number;
  pdfStoredInFirestore?: boolean;
  pdfChunkCount?: number;
  summaryFr: string;
  ownerId: string;
  ownerName: string;
  ownerEmail?: string;
  visibility: MaterialVisibility;
  status?: MaterialStatus;
  reviewedBy?: string;
  reviewedAtMs?: number;
  isSeed?: boolean;
  createdAtMs: number;
}

export interface MindMapSubtopic {
  id: string;
  label: string;
  note: string;
  example?: string;
}

export interface MindMapBranch {
  id: string;
  label: string;
  note: string;
  sourceRef: string;
  subtopics: MindMapSubtopic[];
}

export interface MindMapData {
  moduleId: string;
  rootLabel: string;
  rootNote: string;
  branches: MindMapBranch[];
  generatedByAi?: boolean;
  sourceKind?: 'cours' | 'td';
  sourceTitles?: string[];
  sourceMaterialIds?: string[];
}

export interface FlashcardItem {
  id: string;
  frontFr: string;
  backAr: string;
  backFr: string;
  codeSnippet?: string;
  formulaLatex?: string;
  sourceRef: string;
}

export interface ChallengeMcqOption {
  id: string;
  textFr: string;
  textAr?: string;
  latex?: string;
}

export interface CodeChallenge {
  id: string;
  kind: 'fill_blanks' | 'bug_fix' | 'mcq';
  format?: 'code_slots' | 'mcq_formula' | 'mcq_meaning';
  isRelationalAlgebra?: boolean;
  latexFormula?: string;
  mcqOptions?: ChallengeMcqOption[];
  correctOptionId?: string;
  moduleId: string;
  sourceTdTitle: string;
  sourceMaterialIds?: string[];
  topicTag?: string;
  languageLabel: string;
  promptAr: string;
  promptFr: string;
  /**
   * Optional broken snippet shown for reference before fixing in bug_fix mode.
   */
  buggyCode?: string;
  /**
   * Code template containing placeholders formatted as ___1___, ___2___, etc.
   */
  codeTemplate: string;
  correctTokens: string[];
  wordBank: string[];
  explanationAr: string;
  explanationFr: string;
}

export interface ModuleProgress {
  masteredCardIds: string[];
  solvedChallengeIds: string[];
}

export interface StudyNoteItem {
  id: string;
  moduleId: string;
  materialId?: string;
  materialTitle?: string;
  title: string;
  userRawIdeas: string;
  structuredSummaryFr: string;
  structuredSummaryAr: string;
  keyPoints: string[];
  codeOrFormula?: string;
  createdAtMs: number;
}

export type StudyTaskPriority = 'high' | 'medium' | 'normal';
export type StudyTaskKind = 'cours' | 'td' | 'devoir' | 'examen' | 'revision';
export type StudyTaskTargetType = 'general' | 'material' | 'td' | 'flashcards';

export interface StudyTaskItem {
  id: string;
  moduleId: string;
  title: string;
  dueDate: string;
  dueTime?: string;
  durationMinutes?: number;
  priority: StudyTaskPriority;
  kind: StudyTaskKind;
  targetType?: StudyTaskTargetType;
  targetMaterialId?: string;
  targetMaterialTitle?: string;
  exerciseScope?: 'full' | 'selected';
  selectedExercises?: string[];
  notifyOnDevice?: boolean;
  completed: boolean;
  createdAtMs: number;
}

export type PodcastEngine = 'mistral' | 'gemini';

export type PodcastLang = 'ar' | 'fr';

export type ArchVisualType =
  | 'ram'
  | 'cpu'
  | 'buses'
  | 'hierarchy'
  | 'ieee754'
  | 'binary'
  | 'logic_gates'
  | 'karnaugh'
  | 'rom'
  | 'overview';

export interface ArchTermFromDoc {
  fr: string;
  ar: string;
  anchor?:
    | 'case'
    | 'motherboard'
    | 'cpu'
    | 'uc'
    | 'ual'
    | 'registers'
    | 'ram'
    | 'rom'
    | 'ssd'
    | 'chipset'
    | 'bus_data'
    | 'bus_addr'
    | 'bus_ctrl';
}

export interface PodcastTurn {
  id: string;
  speaker: 'Prof' | 'Etudiant';
  chapterTitleFr: string;
  chapterTitleAr: string;
  textFr: string;
  textAr: string;
  slideBulletFr: string;
  slideBulletAr: string;
  codeOrFormula?: string;
  visualType?: ArchVisualType;
  functionsAr?: string[];
  functionsFr?: string[];
  rulesAr?: string[];
  rulesFr?: string[];
  exampleAr?: string;
  exampleFr?: string;
  termsFromDoc?: ArchTermFromDoc[];
  sourceFileRef?: string;
  estimatedSeconds?: number;
}

export interface PodcastEpisode {
  id: string;
  moduleId: string;
  engine: PodcastEngine;
  modelUsed: string;
  language?: PodcastLang;
  titleFr: string;
  titleAr: string;
  overviewFr: string;
  overviewAr: string;
  sourceTitles: string[];
  sourceMaterialIds?: string[];
  turns: PodcastTurn[];
  keyTakeawaysFr: string[];
  keyTakeawaysAr: string[];
  audioUrl?: string;
  audioModel?: string;
  audioUrls?: Partial<Record<PodcastLang, string>>;
  audioModels?: Partial<Record<PodcastLang, string>>;
  createdAtMs: number;
}

export interface PodcastQaItem {
  id: string;
  question: string;
  answerAr: string;
  answerFr: string;
  codeOrFormula?: string;
  createdAtMs: number;
}

export type FlashcardDifficulty = 'hard' | 'medium' | 'easy';

export interface FlashcardScheduleRecord {
  cardId: string;
  rating: FlashcardDifficulty;
  intervalDays: number;
  easeFactor: number;
  repetitions: number;
  mistakeCount: number;
  lastReviewedMs: number;
  dueAtMs: number;
}

export interface ModuleReadinessTelemetry {
  testedMaterialIds: string[];
  attemptedChallengeIds: string[];
  mistakeChallengeIds: string[];
  topicMistakes: Record<string, number>;
  lastPracticedMs?: number;
}

export interface ModuleReadinessSummary {
  moduleId: string;
  scorePct: number;
  totalMaterials: number;
  testedMaterialsCount: number;
  untestedMaterials: CohortMaterial[];
  totalChallenges: number;
  solvedChallengesCount: number;
  mistakeChallengesCount: number;
  totalCards: number;
  masteredCardsCount: number;
  dueCardsCount: number;
  hardCardsCount: number;
  notesCount: number;
  weakTopics: Array<{ topic: string; count: number }>;
}

export interface ModuleCheatSheetData {
  moduleId: string;
  notes: StudyNoteItem[];
  priorityCards: Array<{ card: FlashcardItem; difficulty?: FlashcardDifficulty }>;
  keyChallenges: Array<{ challenge: CodeChallenge; isMistake: boolean }>;
  mindMap: MindMapData | null;
}

