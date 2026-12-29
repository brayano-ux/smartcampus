package com.smartcampus.user;

import com.smartcampus.student.Student;
import com.smartcampus.student.StudentRepository;
import com.smartcampus.teacher.Teacher;
import com.smartcampus.teacher.TeacherRepository;
import com.smartcampus.user.dto.MeResponse;
import com.smartcampus.user.dto.UserResponse;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/** Construit les vues utilisateur enrichies des profils étudiant / enseignant (requêtes groupées). */
@Component
@RequiredArgsConstructor
public class UserMapper {

    private final StudentRepository studentRepository;
    private final TeacherRepository teacherRepository;

    public MeResponse toMe(AppUser u) {
        Student s = studentRepository.findByUserId(u.getId()).orElse(null);
        Teacher t = teacherRepository.findByUserId(u.getId()).orElse(null);
        return new MeResponse(u.getId(), u.getKeycloakId(), u.getEmail(), u.getFirstName(), u.getLastName(),
                u.getPhone(), u.getRole(), u.isActive(),
                s != null ? s.getId() : null, s != null ? s.getMatricule() : null, t != null ? t.getId() : null);
    }

    public UserResponse toResponse(AppUser u) {
        return toResponses(List.of(u)).getFirst();
    }

    public List<UserResponse> toResponses(List<AppUser> users) {
        List<Long> ids = users.stream().map(AppUser::getId).toList();
        Map<Long, Student> students = ids.isEmpty() ? Map.of() : studentRepository.findByUserIdIn(ids).stream()
                .collect(Collectors.toMap(s -> s.getUser().getId(), Function.identity()));
        Map<Long, Teacher> teachers = ids.isEmpty() ? Map.of() : teacherRepository.findByUserIdIn(ids).stream()
                .collect(Collectors.toMap(t -> t.getUser().getId(), Function.identity()));
        return users.stream().map(u -> {
            Student s = students.get(u.getId());
            Teacher t = teachers.get(u.getId());
            return new UserResponse(u.getId(), u.getKeycloakId(), u.getEmail(), u.getFirstName(), u.getLastName(),
                    u.getPhone(), u.getRole(), u.isActive(),
                    s != null ? s.getId() : null, s != null ? s.getMatricule() : null,
                    t != null ? t.getId() : null, u.getCreatedAt(), null);
        }).toList();
    }
}
