package com.psdp.backend.support.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.psdp.backend.support.entity.SupportAssignment;
import com.psdp.backend.support.entity.SupportTicket;

public interface SupportAssignmentRepository extends JpaRepository<SupportAssignment, Long> {

    List<SupportAssignment> findByTicketOrderByAssignedAtDesc(SupportTicket ticket);
}
