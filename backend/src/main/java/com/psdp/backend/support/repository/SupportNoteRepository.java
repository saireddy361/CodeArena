package com.psdp.backend.support.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.psdp.backend.support.entity.SupportNote;
import com.psdp.backend.support.entity.SupportTicket;

public interface SupportNoteRepository extends JpaRepository<SupportNote, Long> {

    List<SupportNote> findByTicketOrderByCreatedAtAsc(SupportTicket ticket);
}
