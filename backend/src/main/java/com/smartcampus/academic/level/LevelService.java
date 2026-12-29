package com.smartcampus.academic.level;

import com.smartcampus.academic.program.ProgramService;
import com.smartcampus.common.exception.ConflictException;
import com.smartcampus.common.exception.NotFoundException;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class LevelService {

    private final LevelRepository levelRepository;
    private final ProgramService programService;

    public List<LevelResponse> list(Long programId) {
        return levelRepository.search(programId).stream().map(LevelResponse::from).toList();
    }

    public LevelResponse get(Long id) {
        return LevelResponse.from(require(id));
    }

    public Level require(Long id) {
        return levelRepository.findWithProgramById(id).orElseThrow(() -> NotFoundException.of("Niveau", id));
    }

    @Transactional
    public LevelResponse create(LevelRequest request) {
        if (levelRepository.existsByProgramIdAndCodeIgnoreCase(request.programId(), request.code())) {
            throw new ConflictException("Le niveau « " + request.code() + " » existe déjà dans cette filière");
        }
        Level l = new Level();
        apply(l, request);
        return LevelResponse.from(levelRepository.save(l));
    }

    @Transactional
    public LevelResponse update(Long id, LevelRequest request) {
        Level l = require(id);
        if (levelRepository.existsByProgramIdAndCodeIgnoreCaseAndIdNot(request.programId(), request.code(), id)) {
            throw new ConflictException("Le niveau « " + request.code() + " » existe déjà dans cette filière");
        }
        apply(l, request);
        return LevelResponse.from(l);
    }

    @Transactional
    public void delete(Long id) {
        levelRepository.delete(require(id));
        levelRepository.flush();
    }

    private void apply(Level l, LevelRequest r) {
        l.setCode(r.code().trim().toUpperCase());
        l.setName(r.name().trim());
        l.setYearOrder(r.yearOrder().shortValue());
        l.setProgram(programService.require(r.programId()));
    }
}
