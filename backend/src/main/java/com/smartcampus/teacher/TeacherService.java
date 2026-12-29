package com.smartcampus.teacher;

import com.smartcampus.common.exception.NotFoundException;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class TeacherService {

    private final TeacherRepository teacherRepository;

    public List<TeacherResponse> list(Long departmentId) {
        return teacherRepository.search(departmentId).stream().map(TeacherResponse::from).toList();
    }

    public TeacherResponse get(Long id) {
        return teacherRepository.findDetailedById(id).map(TeacherResponse::from)
                .orElseThrow(() -> NotFoundException.of("Enseignant", id));
    }

    public Teacher require(Long id) {
        return teacherRepository.findById(id).orElseThrow(() -> NotFoundException.of("Enseignant", id));
    }
}
