package com.psdp.backend.support.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.psdp.backend.support.entity.SupportMessage;
import com.psdp.backend.support.entity.SupportTicket;

public interface SupportMessageRepository extends JpaRepository<SupportMessage, Long> {

    List<SupportMessage> findByTicketOrderByCreatedAtAsc(SupportTicket ticket);

    long countByTicket(SupportTicket ticket);
}
