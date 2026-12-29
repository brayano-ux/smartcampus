package com.smartcampus.academic.department;

import com.smartcampus.common.exception.ConflictException;
import com.smartcampus.common.exception.NotFoundException;
import com.smartcampus.teacher.TeacherService;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DepartmentService {

    private final DepartmentRepository departmentRepository;
    private final TeacherService teacherService;

    public List<DepartmentResponse> list() {
        return departmentRepository.findAllByOrderByNameAsc().stream().map(DepartmentResponse::from).toList();
    }

    public DepartmentResponse get(Long id) {
        return DepartmentResponse.from(require(id));
    }

    public Department require(Long id) {
        return departmentRepository.findById(id).orElseThrow(() -> NotFoundException.of("Département", id));
    }

    @Transactional
    public DepartmentResponse create(DepartmentRequest request) {
        if (departmentRepository.existsByCodeIgnoreCase(request.code())) {
            throw new ConflictException("Le code de département « " + request.code() + " » existe déjà");
        }
        Department d = new Department();
        apply(d, request);
        return DepartmentResponse.from(departmentRepository.save(d));
    }

    @Transactional
    public DepartmentResponse update(Long id, DepartmentRequest request) {
        Department d = require(id);
        if (departmentRepository.existsByCodeIgnoreCaseAndIdNot(request.code(), id)) {
            throw new ConflictException("Le code de département « " + request.code() + " » existe déjà");
        }
        apply(d, request);
        return DepartmentResponse.from(d);
    }

    @Transactional
    public void delete(Long id) {
        departmentRepository.delete(require(id));
        departmentRepository.flush();
    }

    private void apply(Department d, DepartmentRequest r) {
        d.setCode(r.code().trim().toUpperCase());
        d.setName(r.name().trim());
        d.setDescription(r.description());
        d.setHeadTeacher(r.headTeacherId() != null ? teacherService.require(r.headTeacherId()) : null);
    }
}
