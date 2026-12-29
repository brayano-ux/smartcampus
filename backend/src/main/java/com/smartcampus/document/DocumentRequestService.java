package com.smartcampus.document;

import com.smartcampus.common.Strings;
import com.smartcampus.common.exception.NotFoundException;
import com.smartcampus.notification.NotificationService;
import com.smartcampus.notification.NotificationType;
import com.smartcampus.security.CurrentUserService;
import com.smartcampus.student.Student;
import java.time.Instant;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DocumentRequestService {

    private final DocumentRequestRepository repository;
    private final CurrentUserService currentUserService;
    private final NotificationService notificationService;

    @Transactional
    public DocumentRequestResponse create(CreateDocumentRequest request) {
        Student me = currentUserService.currentStudent();
        DocumentRequest d = new DocumentRequest();
        d.setStudent(me);
        d.setType(request.type());
        d.setComment(Strings.trimToNull(request.comment()));
        repository.saveAndFlush(d);
        return DocumentRequestResponse.from(d);
    }

    public List<DocumentRequestResponse> search(DocumentStatus status) {
        return repository.search(status).stream().map(DocumentRequestResponse::from).toList();
    }

    public List<DocumentRequestResponse> mine() {
        Student me = currentUserService.currentStudent();
        return repository.findByStudent(me.getId()).stream().map(DocumentRequestResponse::from).toList();
    }

    @Transactional
    public DocumentRequestResponse updateStatus(Long id, DocumentStatus status) {
        DocumentRequest d = repository.findDetailedById(id)
                .orElseThrow(() -> NotFoundException.of("Demande de document", id));
        if (d.getStatus() != status) {
            d.setStatus(status);
            d.setProcessedAt(Instant.now());
            d.setProcessedBy(currentUserService.currentUser());
            notificationService.notify(d.getStudent().getUser().getId(), NotificationType.DOCUMENT,
                    "Demande de document mise à jour",
                    "Votre demande « " + typeLabel(d.getType()) + " » est maintenant : " + statusLabel(status) + ".",
                    "/documents");
        }
        return DocumentRequestResponse.from(d);
    }

    static String typeLabel(DocumentType type) {
        return switch (type) {
            case ATTESTATION_INSCRIPTION -> "Attestation d'inscription";
            case RELEVE_NOTES -> "Relevé de notes";
            case CERTIFICAT_SCOLARITE -> "Certificat de scolarité";
        };
    }

    static String statusLabel(DocumentStatus status) {
        return switch (status) {
            case REQUESTED -> "demandée";
            case IN_PROGRESS -> "en cours de traitement";
            case READY -> "prête à être retirée";
            case DELIVERED -> "délivrée";
            case REJECTED -> "rejetée";
        };
    }
}
