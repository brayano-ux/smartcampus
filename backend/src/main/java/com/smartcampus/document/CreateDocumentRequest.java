package com.smartcampus.document;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateDocumentRequest(@NotNull DocumentType type, @Size(max = 255) String comment) {
}
