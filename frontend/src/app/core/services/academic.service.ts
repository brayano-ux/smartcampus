import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { api, toParams } from '../http/api.utils';
import {
  AcademicYear,
  AcademicYearRequest,
  Course,
  CourseRequest,
  Department,
  DepartmentRequest,
  Level,
  LevelRequest,
  Program,
  ProgramRequest,
  Room,
  RoomRequest,
  Teacher,
} from '../models';

/**
 * Structure académique (lecture : tout utilisateur connecté ; écriture : ADMIN, SCOLARITE).
 * Partagé par plusieurs fonctionnalités (emploi du temps, inscriptions, utilisateurs…).
 */
@Injectable({ providedIn: 'root' })
export class AcademicService {
  private readonly http = inject(HttpClient);

  // Départements
  departments(): Observable<Department[]> {
    return this.http.get<Department[]>(api('/departments'));
  }
  saveDepartment(body: DepartmentRequest, id?: number): Observable<Department> {
    return id
      ? this.http.put<Department>(api(`/departments/${id}`), body)
      : this.http.post<Department>(api('/departments'), body);
  }
  deleteDepartment(id: number): Observable<void> {
    return this.http.delete<void>(api(`/departments/${id}`));
  }

  // Filières
  programs(departmentId?: number | null): Observable<Program[]> {
    return this.http.get<Program[]>(api('/programs'), { params: toParams({ departmentId }) });
  }
  saveProgram(body: ProgramRequest, id?: number): Observable<Program> {
    return id ? this.http.put<Program>(api(`/programs/${id}`), body) : this.http.post<Program>(api('/programs'), body);
  }
  deleteProgram(id: number): Observable<void> {
    return this.http.delete<void>(api(`/programs/${id}`));
  }

  // Niveaux
  levels(programId?: number | null): Observable<Level[]> {
    return this.http.get<Level[]>(api('/levels'), { params: toParams({ programId }) });
  }
  saveLevel(body: LevelRequest, id?: number): Observable<Level> {
    return id ? this.http.put<Level>(api(`/levels/${id}`), body) : this.http.post<Level>(api('/levels'), body);
  }
  deleteLevel(id: number): Observable<void> {
    return this.http.delete<void>(api(`/levels/${id}`));
  }

  // Années académiques
  academicYears(): Observable<AcademicYear[]> {
    return this.http.get<AcademicYear[]>(api('/academic-years'));
  }
  currentAcademicYear(): Observable<AcademicYear> {
    return this.http.get<AcademicYear>(api('/academic-years/current'));
  }
  saveAcademicYear(body: AcademicYearRequest, id?: number): Observable<AcademicYear> {
    return id
      ? this.http.put<AcademicYear>(api(`/academic-years/${id}`), body)
      : this.http.post<AcademicYear>(api('/academic-years'), body);
  }
  setCurrentAcademicYear(id: number): Observable<AcademicYear> {
    return this.http.patch<AcademicYear>(api(`/academic-years/${id}/current`), null);
  }
  deleteAcademicYear(id: number): Observable<void> {
    return this.http.delete<void>(api(`/academic-years/${id}`));
  }

  // Matières
  courses(filter: { levelId?: number | null; teacherId?: number | null; semester?: number | null } = {}): Observable<
    Course[]
  > {
    return this.http.get<Course[]>(api('/courses'), { params: toParams(filter) });
  }
  myCourses(): Observable<Course[]> {
    return this.http.get<Course[]>(api('/me/courses'));
  }
  saveCourse(body: CourseRequest, id?: number): Observable<Course> {
    return id ? this.http.put<Course>(api(`/courses/${id}`), body) : this.http.post<Course>(api('/courses'), body);
  }
  deleteCourse(id: number): Observable<void> {
    return this.http.delete<void>(api(`/courses/${id}`));
  }

  // Salles
  rooms(): Observable<Room[]> {
    return this.http.get<Room[]>(api('/rooms'));
  }
  saveRoom(body: RoomRequest, id?: number): Observable<Room> {
    return id ? this.http.put<Room>(api(`/rooms/${id}`), body) : this.http.post<Room>(api('/rooms'), body);
  }
  deleteRoom(id: number): Observable<void> {
    return this.http.delete<void>(api(`/rooms/${id}`));
  }

  // Enseignants
  teachers(departmentId?: number | null): Observable<Teacher[]> {
    return this.http.get<Teacher[]>(api('/teachers'), { params: toParams({ departmentId }) });
  }
}
