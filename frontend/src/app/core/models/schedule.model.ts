export type SessionType = 'CM' | 'TD' | 'TP';

/** 1 = lundi … 6 = samedi (7 = dimanche). */
export type DayOfWeek = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface ScheduleSlotRequest {
  courseId: number;
  roomId: number;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  sessionType: SessionType;
}

export interface ScheduleSlotResponse {
  id: number;
  courseId: number;
  courseCode: string;
  courseTitle: string;
  roomId: number;
  roomCode: string;
  teacherName: string | null;
  levelName: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  sessionType: SessionType;
}

export interface ScheduleQuery {
  levelId?: number | null;
  teacherId?: number | null;
  roomId?: number | null;
  academicYearId?: number | null;
}
