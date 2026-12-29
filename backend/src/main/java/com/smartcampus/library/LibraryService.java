package com.smartcampus.library;

import com.smartcampus.common.PageResponse;
import com.smartcampus.common.Strings;
import com.smartcampus.common.exception.ConflictException;
import com.smartcampus.common.exception.NotFoundException;
import com.smartcampus.security.CurrentUserService;
import com.smartcampus.user.UserService;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class LibraryService {

    static final Duration DEFAULT_LOAN_DURATION = Duration.ofDays(14);

    private final BookRepository bookRepository;
    private final LoanRepository loanRepository;
    private final UserService userService;
    private final CurrentUserService currentUserService;

    // ------------------------------------------------------------------ livres

    public PageResponse<BookResponse> search(String search, Pageable pageable) {
        return PageResponse.of(bookRepository.search(Strings.likePattern(search), pageable), BookResponse::from);
    }

    public BookResponse get(Long id) {
        return BookResponse.from(requireBook(id));
    }

    @Transactional
    public BookResponse create(BookRequest request) {
        String isbn = Strings.trimToNull(request.isbn());
        if (isbn != null && bookRepository.existsByIsbn(isbn)) {
            throw new ConflictException("Un livre avec l'ISBN « " + isbn + " » existe déjà");
        }
        Book b = new Book();
        apply(b, request);
        b.setCopiesTotal(request.copiesTotal());
        b.setCopiesAvailable(request.copiesTotal());
        return BookResponse.from(bookRepository.save(b));
    }

    @Transactional
    public BookResponse update(Long id, BookRequest request) {
        Book b = bookRepository.lockById(id).orElseThrow(() -> NotFoundException.of("Livre", id));
        String isbn = Strings.trimToNull(request.isbn());
        if (isbn != null && bookRepository.existsByIsbnAndIdNot(isbn, id)) {
            throw new ConflictException("Un livre avec l'ISBN « " + isbn + " » existe déjà");
        }
        int borrowed = b.getCopiesTotal() - b.getCopiesAvailable();
        if (request.copiesTotal() < borrowed) {
            throw new ConflictException("Impossible : " + borrowed + " exemplaire(s) sont actuellement empruntés");
        }
        apply(b, request);
        b.setCopiesTotal(request.copiesTotal());
        b.setCopiesAvailable(request.copiesTotal() - borrowed);
        return BookResponse.from(b);
    }

    @Transactional
    public void delete(Long id) {
        Book b = requireBook(id);
        if (loanRepository.existsByBookIdAndReturnedAtIsNull(id)) {
            throw new ConflictException("Ce livre a des emprunts en cours");
        }
        bookRepository.delete(b);
        bookRepository.flush();
    }

    // ---------------------------------------------------------------- emprunts

    @Transactional
    public LoanResponse borrow(LoanRequest request) {
        Book book = bookRepository.lockById(request.bookId())
                .orElseThrow(() -> NotFoundException.of("Livre", request.bookId()));
        if (book.getCopiesAvailable() <= 0) {
            throw new ConflictException("Indisponible", "Plus aucun exemplaire disponible pour « "
                    + book.getTitle() + " »");
        }
        Loan loan = new Loan();
        loan.setBook(book);
        loan.setUser(userService.require(request.userId()));
        Instant now = Instant.now();
        loan.setBorrowedAt(now);
        loan.setDueAt(request.dueAt() != null ? request.dueAt() : now.plus(DEFAULT_LOAN_DURATION));
        book.setCopiesAvailable(book.getCopiesAvailable() - 1);
        loanRepository.saveAndFlush(loan);
        return LoanResponse.from(loan, now);
    }

    @Transactional
    public LoanResponse giveBack(Long loanId) {
        Loan loan = loanRepository.findDetailedById(loanId).orElseThrow(() -> NotFoundException.of("Emprunt", loanId));
        if (loan.getReturnedAt() != null) {
            throw new ConflictException("Cet emprunt a déjà été retourné");
        }
        Book book = bookRepository.lockById(loan.getBook().getId()).orElseThrow();
        loan.setReturnedAt(Instant.now());
        book.setCopiesAvailable(Math.min(book.getCopiesTotal(), book.getCopiesAvailable() + 1));
        return LoanResponse.from(loan, Instant.now());
    }

    public List<LoanResponse> loans(boolean activeOnly) {
        Instant now = Instant.now();
        return loanRepository.search(activeOnly).stream().map(l -> LoanResponse.from(l, now)).toList();
    }

    public List<LoanResponse> myLoans() {
        Instant now = Instant.now();
        return loanRepository.findByUser(currentUserService.currentUserId()).stream()
                .map(l -> LoanResponse.from(l, now)).toList();
    }

    private Book requireBook(Long id) {
        return bookRepository.findById(id).orElseThrow(() -> NotFoundException.of("Livre", id));
    }

    private static void apply(Book b, BookRequest r) {
        b.setIsbn(Strings.trimToNull(r.isbn()));
        b.setTitle(r.title().trim());
        b.setAuthor(r.author().trim());
        b.setPublisher(Strings.trimToNull(r.publisher()));
        b.setPublicationYear(r.publicationYear() != null ? r.publicationYear().shortValue() : null);
    }
}
