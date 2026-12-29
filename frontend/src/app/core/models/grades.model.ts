export type EvaluationType = 'CC' | 'TP' | 'EXAM' | 'RATTRAPAGE';

export interface EvaluationRequest {
  courseId: number;
  title: string;
  type: EvaluationType;
  weight: number;
  evalDate: string;
}

export interface EvaluationResponse extends EvaluationRequest {
  id: number;
  courseCode?: string;
  courseTitle?: string;
  published: boolean;
  publishedAt?: string | null;
}

export interface GradeSheetRow {
  studentId: number;
  matricule: string | null;
  studentName: string;
  value: number | null;
  comment: string | null;
}

export interface GradeEntry {
  studentId: number;
  value: number | null;
  comment: string | null;
}

export interface TranscriptGrade {
  evaluationTitle: string;
  type: EvaluationType;
  weight: number;
  value: number | null;
}

export interface TranscriptCourse {
  courseId: number;
  code: string;
  title: string;
  semester: number;
  credits: number;
  coefficient: number;
  grades: TranscriptGrade[];
  average: number | null;
  validated: boolean;
}

export interface TranscriptResponse {
  studentId: number;
  studentName: string;
  matricule: string | null;
  academicYearLabel: string;
  levelName: string;
  courses: TranscriptCourse[];
  generalAverage: number | null;
  creditsEarned: number;
  creditsTotal: number;
}
