package com.psdp.backend.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.psdp.backend.entity.CertificateAsset;

@Repository
public interface CertificateAssetRepository extends JpaRepository<CertificateAsset, Long> {
    Optional<CertificateAsset> findByAssetKey(String assetKey);
}