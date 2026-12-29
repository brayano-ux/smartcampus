import { Gender, Role } from './common.model';
import { AnnouncementResponse } from './communication.model';
import { ScheduleSlotResponse } from './schedule.model';

export interface PublicLevel {
  id: number;
  code: string;
  name: string;
}

export interface PublicProgram {
  id: number;
  code: string;
  name: string;
  degreeType: string;
  departmentName: string;
  levels: PublicLevel[];
}

export interface RegisterRequest {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phone: string;
  birthDate: string;
  birthPlace: string;
  gender: Gender;
  address: string;
  levelId: number;
}

export interface RegisterResponse {
  userId: number;
  email: string;
}

export interface MeResponse {
  id: number;
  keycloakId: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  role: Role;
  active: boolean;
  studentId: number | null;
  matricule: string | null;
  teacherId: number | null;
}

export interface UpdateProfileRequest {
  firstName: string;
  lastName: string;
  phone: string | null;
}

export interface DashboardCard {
  key: string;
  label: string;
  value: string;
  icon: string;
}

export interface DashboardResponse {
  role: Role;
  cards: DashboardCard[];
  nextSlots: ScheduleSlotResponse[];
  latestAnnouncements: AnnouncementResponse[];
}

export interface UserResponse extends MeResponse {
  createdAt: string;
  /** Renseigné uniquement à la création : l'e-mail « définir le mot de passe » est-il parti ? */
  invitationEmailSent?: boolean;
}

export interface CreateUserRequest {
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  role: Exclude<Role, 'ETUDIANT'>;
  staffNumber?: string | null;
  grade?: string | null;
  specialty?: string | null;
  departmentId?: number | null;
}

export interface UserStatusRequest {
  active: boolean;
}
