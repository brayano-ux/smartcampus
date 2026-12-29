package com.smartcampus.academic.program;

import com.smartcampus.academic.department.DepartmentService;
import com.smartcampus.academic.level.Level;
import com.smartcampus.academic.level.LevelRepository;
import com.smartcampus.common.exception.ConflictException;
import com.smartcampus.common.exception.NotFoundException;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ProgramService {

    private final ProgramRepository programRepository;
    private final LevelRepository levelRepository;
    private final DepartmentService departmentService;

    public List<ProgramResponse> list(Long departmentId) {
        return programRepository.search(departmentId).stream().map(ProgramResponse::from).toList();
    }

    public List<PublicProgramResponse> publicCatalog() {
        Map<Long, List<Level>> levelsByProgram = levelRepository.findAllWithProgram().stream()
                .collect(Collectors.groupingBy(l -> l.getProgram().getId()));
        return programRepository.search(null).stream()
                .map(p -> new PublicProgramResponse(p.getId(), p.getCode(), p.getName(), p.getDegreeType(),
                        p.getDepartment().getName(),
                        levelsByProgram.getOrDefault(p.getId(), List.of()).stream()
                                .map(l -> new PublicProgramResponse.LevelItem(l.getId(), l.getCode(), l.getName()))
                                .toList()))
                .toList();
    }

    public ProgramResponse get(Long id) {
        return ProgramResponse.from(require(id));
    }

    public Program require(Long id) {
        return programRepository.findById(id).orElseThrow(() -> NotFoundException.of("Filière", id));
    }

    @Transactional
    public ProgramResponse create(ProgramRequest request) {
        if (programRepository.existsByCodeIgnoreCase(request.code())) {
            throw new ConflictException("Le code de filière « " + request.code() + " » existe déjà");
        }
        Program p = new Program();
        apply(p, request);
        return ProgramResponse.from(programRepository.save(p));
    }

    @Transactional
    public ProgramResponse update(Long id, ProgramRequest request) {
        Program p = require(id);
        if (programRepository.existsByCodeIgnoreCaseAndIdNot(request.code(), id)) {
            throw new ConflictException("Le code de filière « " + request.code() + " » existe déjà");
        }
        apply(p, request);
        return ProgramResponse.from(p);
    }

    @Transactional
    public void delete(Long id) {
        programRepository.delete(require(id));
        programRepository.flush();
    }

    private void apply(Program p, ProgramRequest r) {
        p.setCode(r.code().trim().toUpperCase());
        p.setName(r.name().trim());
        p.setDegreeType(r.degreeType());
        p.setDurationYears(r.durationYears().shortValue());
        p.setDepartment(departmentService.require(r.departmentId()));
    }
}
