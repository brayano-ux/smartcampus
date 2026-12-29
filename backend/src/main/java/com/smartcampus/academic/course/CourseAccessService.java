package com.smartcampus.academic.course;

import com.smartcampus.common.exception.ForbiddenException;
import com.smartcampus.security.CurrentUserService;
import com.smartcampus.user.AppUser;
import com.smartcampus.user.Role;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/** Règle métier : seul l'enseignant de la matière (ou la scolarité) gère ses évaluations et notes. */
@Service
@RequiredArgsConstructor
public class CourseAccessService {

    private final CurrentUserService currentUserService;

    /**
     * @param allowAdmin {@code true} si l'administrateur est aussi autorisé (lecture)
     */
    public void assertCanManage(Course course, boolean allowAdmin) {
        if (currentUserService.hasRole(Role.SCOLARITE) || (allowAdmin && currentUserService.hasRole(Role.ADMIN))) {
            return;
        }
        if (currentUserService.hasRole(Role.ENSEIGNANT) && isTeacherOf(course, currentUserService.currentUser())) {
            return;
        }
        throw new ForbiddenException("Seul l'enseignant de la matière « " + course.getCode()
                + " » ou la scolarité peut effectuer cette opération.");
    }

    public static boolean isTeacherOf(Course course, AppUser user) {
        return course.getTeacher() != null && course.getTeacher().getUser().getId().equals(user.getId());
    }
}
