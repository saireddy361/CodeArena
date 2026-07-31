package com.psdp.backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.psdp.backend.entity.ManagedCertification;

@Repository
public interface ManagedCertificationRepository extends JpaRepository<ManagedCertification, Long> {

    List<ManagedCertification> findByStatusOrderByCreatedAtDesc(String status);

    long countByStatus(String status);

    @Query(value = "SELECT * FROM managed_certifications c WHERE " +
           "(cast(:search as text) IS NULL OR " +
           "position(lower(cast(:search as text)) in lower(cast(c.name as text))) > 0 OR " +
           "position(lower(cast(:search as text)) in lower(cast(c.description as text))) > 0) " +
           "AND (cast(:category as text) IS NULL OR c.category = :category) " +
           "AND (cast(:language as text) IS NULL OR c.language = :language) " +
           "AND (cast(:difficulty as text) IS NULL OR c.difficulty = :difficulty) " +
           "AND (cast(:status as text) IS NULL OR c.status = :status)",
           nativeQuery = true)
    List<ManagedCertification> search(@Param("search") String search,
                                      @Param("category") String category,
                                      @Param("language") String language,
                                      @Param("difficulty") String difficulty,
                                      @Param("status") String status);

    @Query("SELECT c.language, COUNT(uc.id) FROM ManagedCertification c " +
           "LEFT JOIN UserCertificate uc ON uc.managedCertificationId = c.id " +
           "GROUP BY c.language ORDER BY COUNT(uc.id) DESC")
    List<Object[]> findMostPopularLanguages();

    @Query("SELECT c.category, COUNT(c.id) FROM ManagedCertification c GROUP BY c.category")
    List<Object[]> countByCategory();

    Optional<ManagedCertification> findByName(String name);
}
