/*
 * Modèles « Should have ». Le contrat d'API ne détaille pas tous les champs :
 * ils sont alignés sur le schéma SQL (database/migrations/V1__schema.sql) en camelCase.
 */

/* ---------- Frais et paiements ---------- */
export interface Fee {
  id: number;
  label: string;
  amount: number;
  currency: string;
  academicYearId: number;
  academicYearLabel?: string;
  levelId: number;
  levelName?: string;
}
export interface FeeRequest {
  label: string;
  amount: number;
  academicYearId: number;
  levelId: number;
}

export type PaymentMethod = 'CASH' | 'MOBILE_MONEY' | 'BANK_TRANSFER' | 'CHEQUE';

export interface PaymentRequest {
  enrollmentId: number;
  amount: number;
  method: PaymentMethod;
  reference: string | null;
}

export interface Payment {
  id: number;
  enrollmentId: number;
  studentName?: string;
  matricule?: string | null;
  amount: number;
  method: PaymentMethod;
  reference: string | null;
  paidAt: string;
  recordedByName?: string | null;
}

export interface FinanceResponse {
  totalDue: number;
  totalPaid: number;
  balance: number;
  currency: string;
  fees: Fee[];
  payments: Payment[];
}

/* ---------- Réclamations ---------- */
export type ClaimStatus = 'OPEN' | 'IN_PROGRESS' | 'ACCEPTED' | 'REJECTED';

export interface ClaimRequest {
  gradeId?: number | null;
  subject: string;
  description: string;
}

export interface ClaimUpdateRequest {
  status: ClaimStatus;
  response: string | null;
}

export interface Claim {
  id: number;
  studentId?: number;
  studentName?: string;
  matricule?: string | null;
  gradeId: number | null;
  courseCode?: string | null;
  evaluationTitle?: string | null;
  subject: string;
  description: string;
  status: ClaimStatus;
  response: string | null;
  createdAt: string;
  updatedAt?: string | null;
}

/* ---------- Demandes de documents ---------- */
export type DocumentType = 'ATTESTATION_INSCRIPTION' | 'RELEVE_NOTES' | 'CERTIFICAT_SCOLARITE';
export type DocumentRequestStatus = 'REQUESTED' | 'IN_PROGRESS' | 'READY' | 'DELIVERED' | 'REJECTED';

export interface DocumentRequestCreate {
  type: DocumentType;
  comment: string | null;
}

export interface DocumentRequest {
  id: number;
  studentId?: number;
  studentName?: string;
  matricule?: string | null;
  type: DocumentType;
  comment: string | null;
  status: DocumentRequestStatus;
  requestedAt: string;
  processedAt?: string | null;
}

/* ---------- Événements ---------- */
export interface CampusEventRequest {
  title: string;
  description: string | null;
  location: string | null;
  startAt: string;
  endAt: string;
  capacity: number | null;
  clubId?: number | null;
}

export interface CampusEvent extends CampusEventRequest {
  id: number;
  clubName?: string | null;
  organizerName?: string | null;
  registeredCount: number;
  registered: boolean;
}

/* ---------- Clubs ---------- */
export interface ClubRequest {
  name: string;
  description: string | null;
  presidentId?: number | null;
}

export interface Club extends ClubRequest {
  id: number;
  presidentName?: string | null;
  createdAt?: string;
  memberCount: number;
  member: boolean;
}

/* ---------- Bibliothèque ---------- */
export interface BookRequest {
  isbn: string | null;
  title: string;
  author: string;
  publisher: string | null;
  publicationYear: number | null;
  copiesTotal: number;
}

export interface Book extends BookRequest {
  id: number;
  copiesAvailable: number;
}

export interface LoanRequest {
  bookId: number;
  userId: number;
  dueAt?: string | null;
}

export interface Loan {
  id: number;
  bookId: number;
  bookTitle: string;
  userId: number;
  userName: string;
  borrowedAt: string;
  dueAt: string;
  returnedAt: string | null;
  overdue: boolean;
}
