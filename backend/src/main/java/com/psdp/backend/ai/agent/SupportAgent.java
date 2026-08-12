package com.psdp.backend.ai.agent;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;

import com.psdp.backend.support.entity.SupportStatus;
import com.psdp.backend.support.entity.SupportTicket;
import com.psdp.backend.support.repository.SupportTicketRepository;

/**
 * Support Agent — the user's support tickets, statuses and history.
 * Used for MY_TICKETS and TICKET_STATUS.
 */
@Service
public class SupportAgent {

    private final SupportTicketRepository ticketRepo;

    public SupportAgent(SupportTicketRepository ticketRepo) {
        this.ticketRepo = ticketRepo;
    }

    public Map<String, Object> collect(AgentContext ctx) {
        Map<String, Object> m = new LinkedHashMap<>();
        List<SupportTicket> tickets = ticketRepo.findByUserOrderByUpdatedAtDesc(ctx.user());
        m.put("ticketCount", tickets.size());
        m.put("openTickets", tickets.stream()
                .filter(t -> t.getStatus() != SupportStatus.CLOSED)
                .count());
        m.put("tickets", tickets.stream().limit(8)
                .map(t -> Map.<String, Object>of(
                        "ticketId", t.getTicketId(),
                        "title", t.getTitle() == null ? "" : t.getTitle(),
                        "category", t.getCategory() == null ? "" : t.getCategory(),
                        "status", t.getStatus() != null ? t.getStatus().name() : null,
                        "updatedAt", t.getUpdatedAt() != null ? t.getUpdatedAt().toString() : null))
                .toList());
        if (!tickets.isEmpty()) {
            SupportTicket latest = tickets.get(0);
            m.put("latestTicket", Map.of(
                    "ticketId", latest.getTicketId(),
                    "title", latest.getTitle() == null ? "" : latest.getTitle(),
                    "status", latest.getStatus() != null ? latest.getStatus().name() : null));
        }
        return m;
    }
}
