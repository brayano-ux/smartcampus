package com.smartcampus.library;

public record BookResponse(Long id, String isbn, String title, String author, String publisher,
                           Integer publicationYear, Integer copiesTotal, Integer copiesAvailable) {

    public static BookResponse from(Book b) {
        return new BookResponse(b.getId(), b.getIsbn(), b.getTitle(), b.getAuthor(), b.getPublisher(),
                b.getPublicationYear() != null ? b.getPublicationYear().intValue() : null,
                b.getCopiesTotal(), b.getCopiesAvailable());
    }
}
