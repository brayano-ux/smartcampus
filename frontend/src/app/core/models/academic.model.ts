import { Gender } from './common.model';

export interface Department {
  id: number;
  code: string;
  name: string;
  description: string | null;
  headTeacherId: number | null;
  headTeacherName: string | null;
}
export type DepartmentRequest = Pick<Department, 'code' | 'name' | 'description' | 'headTeacherId'>;

export interface Program {
  id: number;
  code: string;
  name: string;
  degreeType: DegreeType;
  durationYears: number;
  departmentId: number;
  departmentName: string;
}
export type ProgramRequest = Pick<Program, 'code' | 'name' | 'degreeType' | 'durationYears' | 'departmentId'>;

export interface Level {
  id: number;
  code: string;
  name: string;
  yearOrder: number;
  programId: number;
  programName: string;
}
export type LevelRequest = Pick<Level, 'code' | 'name' | 'yearOrder' | 'programId'>;

export interface AcademicYear {
  id: number;
  label: string;
  startDate: string;
  endDate: string;
  current: boolean;
}
export type AcademicYearRequest = Pick<AcademicYear, 'label' | 'startDate' | 'endDate'>;

export interface Course {
  id: number;
  code: string;
  title: string;
  credits: number;
  coefficient: number;
  hours: number;
  semester: number;
  levelId: number;
  levelName: string;
  teacherId: number | null;
  teacherName: string | null;
}
export type CourseRequest = Pick<
  Course,
  'code' | 'title' | 'credits' | 'coefficient' | 'hours' | 'semester' | 'levelId' | 'teacherId'
>;

export type RoomType = 'AMPHI' | 'SALLE' | 'LABO';
export type DegreeType = 'LICENCE' | 'MASTER' | 'DOCTORAT' | 'BTS' | 'DUT';

export interface Room {
  id: number;
  code: string;
  name: string;
  building: string | null;
  capacity: number;
  type: RoomType;
}
export type RoomRequest = Pick<Room, 'code' | 'name' | 'building' | 'capacity' | 'type'>;

export interface Teacher {
  id: number;
  userId: number;
  staffNumber: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  grade: string | null;
  specialty: string | null;
  departmentId: number | null;
  departmentName: string | null;
}

export interface StudentResponse {
  id: number;
  userId: number;
  matricule: string | null;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  birthDate: string | null;
  birthPlace: string | null;
  gender: Gender | null;
  address: string | null;
  guardianName: string | null;
  guardianPhone: string | null;
  currentLevel: string | null;
}

export type StudentUpdateRequest = Omit<StudentResponse, 'id' | 'userId' | 'matricule' | 'email' | 'currentLevel'>;

export type EnrollmentStatus = 'PENDING' | 'VALIDATED' | 'REJECTED';

export interface EnrollmentResponse {
  id: number;
  studentId: number;
  studentName: string;
  matricule: string | null;
  academicYearId: number;
  academicYearLabel: string;
  levelId: number;
  levelName: string;
  programName: string;
  status: EnrollmentStatus;
  rejectionReason: string | null;
  enrolledAt: string;
  validatedAt: string | null;
}

export interface EnrollmentRequest {
  studentId: number;
  levelId: number;
  academicYearId: number;
}
