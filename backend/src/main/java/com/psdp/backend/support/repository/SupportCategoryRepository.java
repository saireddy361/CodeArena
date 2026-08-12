package com.psdp.backend.support.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.psdp.backend.support.entity.SupportCategory;

public interface SupportCategoryRepository extends JpaRepository<SupportCategory, Long> {

    java.util.List<SupportCategory> findAllByOrderBySortOrderAsc();

    boolean existsByCode(String code);
}
