package com.smartcampus.library;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface LoanRepository extends JpaRepository<Loan, Long> {

    @EntityGraph(attributePaths = {"book", "user"})
    @Query("select l from Loan l where (:active = false or l.returnedAt is null) order by l.borrowedAt desc")
    List<Loan> search(@Param("active") boolean active);

    @EntityGraph(attributePaths = {"book", "user"})
    @Query("select l from Loan l where l.user.id = :userId order by l.borrowedAt desc")
    List<Loan> findByUser(@Param("userId") Long userId);

    @EntityGraph(attributePaths = {"book", "user"})
    @Query("select l from Loan l where l.id = :id")
    Optional<Loan> findDetailedById(@Param("id") Long id);

    boolean existsByBookIdAndReturnedAtIsNull(Long bookId);
}
