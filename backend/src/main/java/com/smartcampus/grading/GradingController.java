package com.smartcampus.grading;

import com.smartcampus.security.Roles;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "Évaluations et notes")
@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class GradingController {

    private final EvaluationService evaluationService;
    private final TranscriptService transcriptService;

    @GetMapping("/courses/{courseId}/evaluations")
    @PreAuthorize(Roles.STAFF_OR_TEACHER)
    public List<EvaluationResponse> listByCourse(@PathVariable Long courseId,
                                                 @RequestParam(required = false) Long academicYearId) {
        return evaluationService.listByCourse(courseId, academicYearId);
    }

    @GetMapping("/evaluations/{id}")
    @PreAuthorize(Roles.STAFF_OR_TEACHER)
    public EvaluationResponse get(@PathVariable Long id) {
        return evaluationService.get(id);
    }

    @PostMapping("/evaluations")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize(Roles.TEACHER_OR_SCOLARITE)
    public EvaluationResponse create(@Valid @RequestBody EvaluationRequest request) {
        return evaluationService.create(request);
    }

    @PutMapping("/evaluations/{id}")
    @PreAuthorize(Roles.TEACHER_OR_SCOLARITE)
    public EvaluationResponse update(@PathVariable Long id, @Valid @RequestBody EvaluationRequest request) {
        return evaluationService.update(id, request);
    }

    @DeleteMapping("/evaluations/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @PreAuthorize(Roles.TEACHER_OR_SCOLARITE)
    public void delete(@PathVariable Long id) {
        evaluationService.delete(id);
    }

    @PatchMapping("/evaluations/{id}/publish")
    @PreAuthorize(Roles.TEACHER_OR_SCOLARITE)
    public EvaluationResponse publish(@PathVariable Long id) {
        return evaluationService.publish(id);
    }

    @GetMapping("/evaluations/{id}/grades")
    @PreAuthorize(Roles.TEACHER_OR_SCOLARITE)
    public List<GradeSheetRow> gradeSheet(@PathVariable Long id) {
        return evaluationService.gradeSheet(id);
    }

    @PutMapping("/evaluations/{id}/grades")
    @PreAuthorize(Roles.TEACHER_OR_SCOLARITE)
    public List<GradeSheetRow> saveGrades(@PathVariable Long id, @RequestBody List<@Valid GradeInput> grades) {
        return evaluationService.saveGrades(id, grades);
    }

    @GetMapping("/me/transcript")
    @PreAuthorize(Roles.STUDENT)
    public TranscriptResponse myTranscript(@RequestParam(required = false) Long academicYearId) {
        return transcriptService.mine(academicYearId);
    }

    @GetMapping("/students/{id}/transcript")
    @PreAuthorize(Roles.STAFF)
    public TranscriptResponse studentTranscript(@PathVariable Long id,
                                                @RequestParam(required = false) Long academicYearId) {
        return transcriptService.forStudent(id, academicYearId);
    }
}
