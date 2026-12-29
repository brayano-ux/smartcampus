package com.smartcampus.academic.academicyear;

import com.smartcampus.common.exception.ConflictException;
import com.smartcampus.common.exception.NotFoundException;
import java.util.List;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AcademicYearService {

    private final AcademicYearRepository repository;

    public List<AcademicYearResponse> list() {
        return repository.findAllByOrderByStartDateDesc().stream().map(AcademicYearResponse::from).toList();
    }

    public AcademicYearResponse get(Long id) {
        return AcademicYearResponse.from(require(id));
    }

    public AcademicYearResponse getCurrent() {
        return AcademicYearResponse.from(current());
    }

    /** Année courante ; 404 si aucune n'est définie. */
    public AcademicYear current() {
        return repository.findByCurrentTrue()
                .orElseThrow(() -> new NotFoundException("Aucune année académique courante n'est définie"));
    }

    public Optional<AcademicYear> findCurrent() {
        return repository.findByCurrentTrue();
    }

    /** Année demandée, ou année courante si {@code id} est nul. */
    public AcademicYear resolve(Long id) {
        return id != null ? require(id) : current();
    }

    public AcademicYear require(Long id) {
        return repository.findById(id).orElseThrow(() -> NotFoundException.of("Année académique", id));
    }

    @Transactional
    public AcademicYearResponse create(AcademicYearRequest request) {
        if (repository.existsByLabel(request.label())) {
            throw new ConflictException("L'année académique « " + request.label() + " » existe déjà");
        }
        AcademicYear a = new AcademicYear();
        a.setLabel(request.label());
        a.setStartDate(request.startDate());
        a.setEndDate(request.endDate());
        a = repository.saveAndFlush(a);
        if (Boolean.TRUE.equals(request.current())) {
            return setCurrent(a.getId());
        }
        return AcademicYearResponse.from(a);
    }

    @Transactional
    public AcademicYearResponse update(Long id, AcademicYearRequest request) {
        AcademicYear a = require(id);
        if (repository.existsByLabelAndIdNot(request.label(), id)) {
            throw new ConflictException("L'année académique « " + request.label() + " » existe déjà");
        }
        a.setLabel(request.label());
        a.setStartDate(request.startDate());
        a.setEndDate(request.endDate());
        repository.flush();
        if (Boolean.TRUE.equals(request.current()) && !a.isCurrent()) {
            return setCurrent(id);
        }
        return AcademicYearResponse.from(a);
    }

    @Transactional
    public AcademicYearResponse setCurrent(Long id) {
        require(id);
        repository.clearCurrent();
        AcademicYear a = require(id);
        a.setCurrent(true);
        repository.flush();
        return AcademicYearResponse.from(a);
    }

    @Transactional
    public void delete(Long id) {
        AcademicYear a = require(id);
        if (a.isCurrent()) {
            throw new ConflictException("Impossible de supprimer l'année académique courante");
        }
        repository.delete(a);
        repository.flush();
    }
}
