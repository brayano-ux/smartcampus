export interface AbsenceRequest {
  scheduleSlotId: number;
  absenceDate: string;
  studentIds: number[];
}

export interface AbsenceResponse {
  id: number;
  studentId: number;
  studentName: string;
  matricule: string | null;
  scheduleSlotId: number;
  courseCode: string;
  courseTitle: string;
  absenceDate: string;
  startTime: string;
  endTime: string;
  justified: boolean;
  justification: string | null;
}

export interface AbsenceQuery {
  studentId?: number | null;
  courseId?: number | null;
  justified?: boolean | null;
  page?: number;
  size?: number;
}
