package com.psdp.backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.psdp.backend.entity.CertificateType;
import com.psdp.backend.entity.UserCertificate;

public interface UserCertificateRepository extends JpaRepository<UserCertificate, Long> {
    List<UserCertificate> findByUserIdOrderByIssueDateDesc(Long userId);

    Optional<UserCertificate> findByUserIdAndCertificateType(Long userId, CertificateType type);

    boolean existsByUserIdAndCertificateType(Long userId, CertificateType type);

    List<UserCertificate> findByManagedCertificationIdOrderByIssueDateDesc(Long managedCertificationId);

    boolean existsByUserIdAndManagedCertificationId(Long userId, Long managedCertificationId);

    int countByManagedCertificationId(Long managedCertificationId);

    int countByManagedCertificationIdIsNotNull();

    List<UserCertificate> findByUserIdAndName(Long userId, String name);

    List<UserCertificate> findAllByOrderByIssueDateDesc();
}
