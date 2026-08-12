package com.psdp.backend.support.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.psdp.backend.entity.User;
import com.psdp.backend.support.entity.SupportTicket;

public interface SupportTicketRepository extends JpaRepository<SupportTicket, Long> {

    List<SupportTicket> findByUserOrderByUpdatedAtDesc(User user);

    List<SupportTicket> findAllByOrderByUpdatedAtDesc();

    boolean existsByTicketId(String ticketId);
}
