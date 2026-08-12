package com.psdp.backend.support.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import com.psdp.backend.entity.Role;
import com.psdp.backend.entity.User;
import com.psdp.backend.repository.UserRepository;
import com.psdp.backend.support.dto.AttachmentDto;
import com.psdp.backend.support.dto.MessageDto;
import com.psdp.backend.support.dto.NoteDto;
import com.psdp.backend.support.dto.NotificationDto;
import com.psdp.backend.support.dto.SupportStatsDto;
import com.psdp.backend.support.dto.TicketDto;
import com.psdp.backend.support.entity.SupportAssignment;
import com.psdp.backend.support.entity.SupportAttachment;
import com.psdp.backend.support.entity.SupportCategory;
import com.psdp.backend.support.entity.SupportMessage;
import com.psdp.backend.support.entity.SupportNote;
import com.psdp.backend.support.entity.SupportNotification;
import com.psdp.backend.support.entity.SupportPriority;
import com.psdp.backend.support.entity.SupportStatus;
import com.psdp.backend.support.entity.SupportTicket;
import com.psdp.backend.support.repository.SupportAssignmentRepository;
import com.psdp.backend.support.repository.SupportAttachmentRepository;
import com.psdp.backend.support.repository.SupportCategoryRepository;
import com.psdp.backend.support.repository.SupportMessageRepository;
import com.psdp.backend.support.repository.SupportNoteRepository;
import com.psdp.backend.support.repository.SupportNotificationRepository;
import com.psdp.backend.support.repository.SupportTicketRepository;

import jakarta.annotation.PostConstruct;

@Service
public class SupportService {

    private static final Path UPLOAD_DIR = Paths.get("uploads", "support");
    private static final int MAX_IMAGES_PER_MESSAGE = 5;
    private static final long MAX_IMAGE_BYTES = 5L * 1024 * 1024;

    private static final List<String> SEED_CATEGORIES = List.of(
            "Account", "Authentication", "Problem Submission", "Compiler",
            "Assessment", "Certificate", "Skill Path", "Leaderboard",
            "Profile", "Performance", "Bug Report", "Feature Request",
            "Payment", "UI Issue", "Other");

    private final SupportTicketRepository ticketRepo;
    private final SupportMessageRepository messageRepo;
    private final SupportAttachmentRepository attachmentRepo;
    private final SupportNoteRepository noteRepo;
    private final SupportCategoryRepository categoryRepo;
    private final SupportAssignmentRepository assignmentRepo;
    private final SupportNotificationRepository notificationRepo;
    private final UserRepository userRepo;

    public SupportService(SupportTicketRepository ticketRepo,
                          SupportMessageRepository messageRepo,
                          SupportAttachmentRepository attachmentRepo,
                          SupportNoteRepository noteRepo,
                          SupportCategoryRepository categoryRepo,
                          SupportAssignmentRepository assignmentRepo,
                          SupportNotificationRepository notificationRepo,
                          UserRepository userRepo) {
        this.ticketRepo = ticketRepo;
        this.messageRepo = messageRepo;
        this.attachmentRepo = attachmentRepo;
        this.noteRepo = noteRepo;
        this.categoryRepo = categoryRepo;
        this.assignmentRepo = assignmentRepo;
        this.notificationRepo = notificationRepo;
        this.userRepo = userRepo;
    }

    @PostConstruct
    public void init() {
        try {
            Files.createDirectories(UPLOAD_DIR);
        } catch (IOException e) {
            throw new RuntimeException("Could not create support upload directory", e);
        }
        seedCategories();
    }

    private void seedCategories() {
        if (categoryRepo.count() > 0) return;
        int order = 1;
        for (String label : SEED_CATEGORIES) {
            String code = label.toUpperCase(Locale.ROOT).replaceAll("[^A-Z0-9]+", "_");
            categoryRepo.save(SupportCategory.builder()
                    .code(code)
                    .label(label)
                    .sortOrder(order++)
                    .build());
        }
    }

    // ------------------------------------------------------------------
    // Categories
    // ------------------------------------------------------------------

    @Transactional(readOnly = true)
    public List<Map<String, String>> listCategories() {
        return categoryRepo.findAllByOrderBySortOrderAsc().stream()
                .map(c -> Map.of("code", c.getCode(), "label", c.getLabel()))
                .collect(Collectors.toList());
    }

    // ------------------------------------------------------------------
    // User-facing
    // ------------------------------------------------------------------

    @Transactional
    public TicketDto createTicket(String userEmail, String title, String categoryCode,
                                  String priority, String description, MultipartFile[] files,
                                  String browserInfo, String pageUrl, String platformVersion) {
        if (title == null || title.isBlank() || title.length() < 5) {
            throw new RuntimeException("Title must be at least 5 characters");
        }
        if (description == null || description.trim().length() < 30) {
            throw new RuntimeException("Description must be at least 30 characters");
        }
        if (description.trim().length() > 3000) {
            throw new RuntimeException("Description must be at most 3000 characters");
        }
        SupportPriority prio;
        try {
            prio = priority == null || priority.isBlank()
                    ? SupportPriority.MEDIUM
                    : SupportPriority.valueOf(priority.toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw new RuntimeException("Invalid priority");
        }
        String category = categoryCode == null || categoryCode.isBlank() ? "OTHER" : categoryCode.trim().toUpperCase(Locale.ROOT);

        User user = userRepo.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // Use a unique placeholder for the pre-save so concurrent ticket creates
        // never collide on the unique ticketId column before the real ID is set.
        SupportTicket ticket = SupportTicket.builder()
                .ticketId("TEMP-" + UUID.randomUUID().toString().substring(0, 8))
                .user(user)
                .title(title.trim())
                .category(category)
                .priority(prio)
                .status(SupportStatus.OPEN)
                .description(description.trim())
                .browserInfo(truncate(browserInfo, 500))
                .pageUrl(truncate(pageUrl, 500))
                .platformVersion(truncate(platformVersion, 100))
                .userEmail(user.getEmail())
                .lastReplyAuthor(user.getFullName())
                .lastReplyRole("USER")
                .lastReplyAt(LocalDateTime.now())
                .build();
        ticket = ticketRepo.save(ticket);

        String year = String.valueOf(LocalDate.now().getYear());
        ticket.setTicketId(String.format("SUP-%s-%06d", year, ticket.getId()));
        ticketRepo.save(ticket);

        SupportMessage first = SupportMessage.builder()
                .ticket(ticket)
                .sender(user)
                .senderRole("USER")
                .body(description.trim())
                .build();
        first = messageRepo.save(first);
        saveAttachments(first, files, false);

        // Notify all admins about the new ticket (critical → flagged).
        notifyAdmins(prio == SupportPriority.CRITICAL ? "CRITICAL_TICKET" : "NEW_TICKET",
                prio == SupportPriority.CRITICAL ? "⚠ Critical ticket " + ticket.getTicketId() : "New ticket " + ticket.getTicketId(),
                title.trim(), ticket.getTicketId());

        return toDto(ticket);
    }

    @Transactional(readOnly = true)
    public List<TicketDto> myTickets(String userEmail) {
        User user = userRepo.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));
        return ticketRepo.findByUserOrderByUpdatedAtDesc(user).stream()
                .map(t -> toDto(t))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public TicketDto getTicket(String requesterEmail, Long ticketId, boolean isAdmin) {
        SupportTicket ticket = ticketRepo.findById(ticketId)
                .orElseThrow(() -> new RuntimeException("Ticket not found"));
        if (!isAdmin && !ticket.getUser().getEmail().equalsIgnoreCase(requesterEmail)) {
            throw new RuntimeException("Ticket not found");
        }
        return toDetailDto(ticket, isAdmin);
    }

    @Transactional
    public TicketDto replyToTicket(String requesterEmail, Long ticketId, String body,
                                   MultipartFile[] files, boolean isAdmin) {
        if (body == null || body.trim().length() < 1) {
            throw new RuntimeException("Message cannot be empty");
        }
        if (body.trim().length() > 3000) {
            throw new RuntimeException("Message must be at most 3000 characters");
        }
        SupportTicket ticket = ticketRepo.findById(ticketId)
                .orElseThrow(() -> new RuntimeException("Ticket not found"));
        if (!isAdmin && !ticket.getUser().getEmail().equalsIgnoreCase(requesterEmail)) {
            throw new RuntimeException("Ticket not found");
        }
        // Users may keep replying to any non-closed ticket (OPEN / PENDING /
        // IN_PROGRESS / RESOLVED) until it is closed.
        if (ticket.getStatus() == SupportStatus.CLOSED) {
            throw new RuntimeException("This ticket is closed and can no longer receive replies");
        }

        User sender = userRepo.findByEmail(requesterEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));

        SupportMessage msg = SupportMessage.builder()
                .ticket(ticket)
                .sender(sender)
                .senderRole(isAdmin ? "ADMIN" : "USER")
                .body(body.trim())
                .build();
        msg = messageRepo.save(msg);
        saveAttachments(msg, files, isAdmin);

        ticket.setLastReplyAuthor(sender.getFullName());
        ticket.setLastReplyRole(isAdmin ? "ADMIN" : "USER");
        ticket.setLastReplyAt(LocalDateTime.now());
        if (isAdmin && ticket.getStatus() == SupportStatus.OPEN) {
            ticket.setStatus(SupportStatus.IN_PROGRESS);
        }
        ticket = ticketRepo.save(ticket);

        if (isAdmin) {
            notifyUser(ticket, "NEW_REPLY", "New reply on " + ticket.getTicketId(),
                    "Support has replied to your ticket.");
        } else {
            notifyAdmins("USER_REPLY", "User replied on " + ticket.getTicketId(),
                    ticket.getUser().getFullName() + " replied to ticket " + ticket.getTicketId(),
                    ticket.getTicketId());
        }
        return toDetailDto(ticket, isAdmin);
    }

    @Transactional
    public TicketDto closeTicket(String userEmail, Long ticketId) {
        SupportTicket ticket = ticketRepo.findById(ticketId)
                .orElseThrow(() -> new RuntimeException("Ticket not found"));
        if (!ticket.getUser().getEmail().equalsIgnoreCase(userEmail)) {
            throw new RuntimeException("Ticket not found");
        }
        if (ticket.getStatus() == SupportStatus.CLOSED) {
            throw new RuntimeException("Ticket is already closed");
        }
        ticket.setStatus(SupportStatus.CLOSED);
        ticket.setClosedAt(LocalDateTime.now());
        ticket = ticketRepo.save(ticket);
        notifyAdmins("TICKET_CLOSED", "Ticket " + ticket.getTicketId() + " closed by user",
                ticket.getTitle(), ticket.getTicketId());
        return toDetailDto(ticket, false);
    }

    // ------------------------------------------------------------------
    // Admin
    // ------------------------------------------------------------------

    @Transactional(readOnly = true)
    public List<TicketDto> adminTickets(String search, String status, String priority,
                                        String category, String assigned, String sort) {
        List<SupportTicket> all = ticketRepo.findAllByOrderByUpdatedAtDesc();
        return all.stream()
                .filter(t -> status == null || status.isBlank() || t.getStatus().name().equalsIgnoreCase(status))
                .filter(t -> priority == null || priority.isBlank() || t.getPriority().name().equalsIgnoreCase(priority))
                .filter(t -> category == null || category.isBlank() || t.getCategory().equalsIgnoreCase(category))
                .filter(t -> matchesAssigned(t, assigned))
                .filter(t -> matchesSearch(t, search))
                .sorted(comparatorFor(sort))
                .map(t -> toDto(t))
                .collect(Collectors.toList());
    }

    private java.util.Comparator<SupportTicket> comparatorFor(String sort) {
        String s = sort == null ? "newest" : sort.toLowerCase(Locale.ROOT);
        switch (s) {
            case "oldest":
                return java.util.Comparator.comparing(SupportTicket::getCreatedAt);
            case "priority":
                // Critical first, then High, Medium, Low; ties newest first.
                return java.util.Comparator
                        .comparingInt((SupportTicket t) -> priorityRank(t.getPriority()))
                        .thenComparing(SupportTicket::getCreatedAt)
                        .reversed();
            case "updated":
                return java.util.Comparator.comparing(SupportTicket::getUpdatedAt).reversed();
            default:
                return java.util.Comparator.comparing(SupportTicket::getCreatedAt).reversed();
        }
    }

    private int priorityRank(SupportPriority p) {
        switch (p) {
            case CRITICAL: return 4;
            case HIGH: return 3;
            case MEDIUM: return 2;
            default: return 1;
        }
    }

    private boolean matchesAssigned(SupportTicket t, String assigned) {
        if (assigned == null || assigned.isBlank()) return true;
        if ("unassigned".equalsIgnoreCase(assigned)) return t.getAssignedAdminName() == null;
        return t.getAssignedAdminName() != null
                && t.getAssignedAdminName().toLowerCase().contains(assigned.toLowerCase());
    }

    private boolean matchesSearch(SupportTicket t, String search) {
        if (search == null || search.isBlank()) return true;
        String s = search.toLowerCase();
        return t.getTicketId().toLowerCase().contains(s)
                || (t.getTitle() != null && t.getTitle().toLowerCase().contains(s))
                || (t.getUser().getFullName() != null && t.getUser().getFullName().toLowerCase().contains(s))
                || (t.getUserEmail() != null && t.getUserEmail().toLowerCase().contains(s));
    }

    @Transactional(readOnly = true)
    public SupportStatsDto stats() {
        List<SupportTicket> all = ticketRepo.findAll();
        long todays = all.stream().filter(t -> t.getCreatedAt().toLocalDate().equals(LocalDate.now())).count();
        return SupportStatsDto.builder()
                .total(all.size())
                .open(all.stream().filter(t -> t.getStatus() == SupportStatus.OPEN).count())
                .pending(all.stream().filter(t -> t.getStatus() == SupportStatus.PENDING).count())
                .inProgress(all.stream().filter(t -> t.getStatus() == SupportStatus.IN_PROGRESS).count())
                .resolved(all.stream().filter(t -> t.getStatus() == SupportStatus.RESOLVED).count())
                .closed(all.stream().filter(t -> t.getStatus() == SupportStatus.CLOSED).count())
                .highPriority(all.stream().filter(t -> t.getPriority() == SupportPriority.HIGH).count())
                .critical(all.stream().filter(t -> t.getPriority() == SupportPriority.CRITICAL).count())
                .today(todays)
                .build();
    }

    @Transactional
    public TicketDto adminUpdateStatus(String adminEmail, Long ticketId, String newStatus) {
        SupportTicket ticket = ticketRepo.findById(ticketId)
                .orElseThrow(() -> new RuntimeException("Ticket not found"));
        SupportStatus target;
        try {
            target = SupportStatus.valueOf(newStatus.toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw new RuntimeException("Invalid status");
        }
        SupportStatus previous = ticket.getStatus();
        ticket.setStatus(target);
        if (target == SupportStatus.CLOSED || target == SupportStatus.RESOLVED) {
            ticket.setClosedAt(LocalDateTime.now());
        }
        ticket = ticketRepo.save(ticket);
        // Notify the user about resolution/closing.
        if ((target == SupportStatus.RESOLVED && previous != SupportStatus.RESOLVED)
                || (target == SupportStatus.CLOSED && previous != SupportStatus.CLOSED)) {
            notifyUser(ticket, target == SupportStatus.RESOLVED ? "TICKET_RESOLVED" : "TICKET_CLOSED",
                    target == SupportStatus.RESOLVED ? "Ticket " + ticket.getTicketId() + " resolved" : "Ticket " + ticket.getTicketId() + " closed",
                    target == SupportStatus.RESOLVED ? "Your ticket has been marked as resolved." : "Your ticket has been closed.");
        }
        return toDetailDto(ticket, true);
    }

    @Transactional
    public TicketDto adminUpdatePriority(Long ticketId, String newPriority) {
        SupportTicket ticket = ticketRepo.findById(ticketId)
                .orElseThrow(() -> new RuntimeException("Ticket not found"));
        try {
            ticket.setPriority(SupportPriority.valueOf(newPriority.toUpperCase(Locale.ROOT)));
        } catch (IllegalArgumentException e) {
            throw new RuntimeException("Invalid priority");
        }
        ticket = ticketRepo.save(ticket);
        return toDetailDto(ticket, true);
    }

    @Transactional
    public TicketDto adminAssign(String adminEmail, Long ticketId, Long adminUserId) {
        SupportTicket ticket = ticketRepo.findById(ticketId)
                .orElseThrow(() -> new RuntimeException("Ticket not found"));
        User admin = adminUserId == null
                ? null
                : userRepo.findById(adminUserId).orElseThrow(() -> new RuntimeException("Admin not found"));
        if (admin != null && admin.getRole() != Role.ADMIN) {
            throw new RuntimeException("Selected user is not an admin");
        }
        if (admin != null) {
            ticket.setAssignedAdmin(admin);
            ticket.setAssignedAdminName(admin.getFullName());
            assignmentRepo.save(SupportAssignment.builder().ticket(ticket).admin(admin).build());
        } else {
            ticket.setAssignedAdmin(null);
            ticket.setAssignedAdminName(null);
        }
        ticket = ticketRepo.save(ticket);
        return toDetailDto(ticket, true);
    }

    @Transactional
    public TicketDto addNote(String adminEmail, Long ticketId, String body) {
        if (body == null || body.isBlank()) {
            throw new RuntimeException("Note cannot be empty");
        }
        SupportTicket ticket = ticketRepo.findById(ticketId)
                .orElseThrow(() -> new RuntimeException("Ticket not found"));
        User admin = userRepo.findByEmail(adminEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));
        noteRepo.save(SupportNote.builder().ticket(ticket).admin(admin).body(body.trim()).build());
        return toDetailDto(ticket, true);
    }

    @Transactional
    public void deleteTicket(Long ticketId) {
        SupportTicket ticket = ticketRepo.findById(ticketId)
                .orElseThrow(() -> new RuntimeException("Ticket not found"));
        // Remove children in dependency order.
        List<SupportMessage> messages = messageRepo.findByTicketOrderByCreatedAtAsc(ticket);
        attachmentRepo.deleteAll(attachmentRepo.findByMessageIn(messages));
        messageRepo.deleteAll(messages);
        noteRepo.deleteAll(noteRepo.findByTicketOrderByCreatedAtAsc(ticket));
        assignmentRepo.deleteAll(assignmentRepo.findByTicketOrderByAssignedAtDesc(ticket));
        ticketRepo.delete(ticket);
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listAdmins() {
        return userRepo.findAll().stream()
                .filter(u -> u.getRole() == Role.ADMIN)
                .map(u -> Map.<String, Object>of("id", u.getId(), "name", u.getFullName(), "email", u.getEmail()))
                .collect(Collectors.toList());
    }

    // ------------------------------------------------------------------
    // Notifications
    // ------------------------------------------------------------------

    @Transactional(readOnly = true)
    public List<NotificationDto> notifications(String userEmail, boolean isAdmin) {
        User user = userRepo.findByEmail(userEmail).orElse(null);
        List<SupportNotification> list = isAdmin
                ? notificationRepo.findByTargetRoleOrderByCreatedAtDesc("ADMIN")
                : (user != null
                        ? notificationRepo.findByTargetRoleAndTargetUserOrderByCreatedAtDesc("USER", user)
                        : List.of());
        return list.stream().limit(30).map(this::toNotificationDto).collect(Collectors.toList());
    }

    @Transactional
    public void markNotificationsRead(String userEmail, boolean isAdmin) {
        if (isAdmin) {
            List<SupportNotification> all = notificationRepo.findByTargetRoleOrderByCreatedAtDesc("ADMIN");
            all.forEach(n -> n.setRead(true));
            notificationRepo.saveAll(all);
            return;
        }
        User user = userRepo.findByEmail(userEmail).orElse(null);
        if (user == null) return;
        List<SupportNotification> mine = notificationRepo
                .findByTargetRoleAndTargetUserOrderByCreatedAtDesc("USER", user);
        mine.forEach(n -> n.setRead(true));
        notificationRepo.saveAll(mine);
    }

    @Transactional
    public void markNotificationRead(String userEmail, boolean isAdmin, Long id) {
        SupportNotification n = notificationRepo.findById(id).orElse(null);
        if (n == null) return;
        if (isAdmin) {
            if (!"ADMIN".equals(n.getTargetRole())) return;
            n.setRead(true);
            notificationRepo.save(n);
            return;
        }
        User user = userRepo.findByEmail(userEmail).orElse(null);
        if (user == null || n.getTargetUser() == null
                || !n.getTargetUser().getId().equals(user.getId())) {
            return;
        }
        n.setRead(true);
        notificationRepo.save(n);
    }

    @Transactional(readOnly = true)
    public long unreadCount(String userEmail, boolean isAdmin) {
        if (isAdmin) {
            return notificationRepo.countByTargetRoleAndReadFalse("ADMIN");
        }
        User user = userRepo.findByEmail(userEmail).orElse(null);
        if (user == null) return 0;
        return notificationRepo.countByTargetRoleAndTargetUserAndReadFalse("USER", user);
    }

    private void notifyUser(SupportTicket ticket, String type, String title, String body) {
        notificationRepo.save(SupportNotification.builder()
                .targetRole("USER")
                .targetUser(ticket.getUser())
                .type(type)
                .title(title)
                .body(body)
                .ticketId(ticket.getTicketId())
                .read(false)
                .build());
    }

    private void notifyAdmins(String type, String title, String body, String ticketId) {
        notificationRepo.save(SupportNotification.builder()
                .targetRole("ADMIN")
                .type(type)
                .title(title)
                .body(body)
                .ticketId(ticketId)
                .read(false)
                .build());
    }

    // ------------------------------------------------------------------
    // Uploads
    // ------------------------------------------------------------------

    private void saveAttachments(SupportMessage message, MultipartFile[] files, boolean isAdmin) {
        if (files == null || files.length == 0) return;
        if (files.length > MAX_IMAGES_PER_MESSAGE) {
            throw new RuntimeException("Maximum 5 attachments per message");
        }
        for (MultipartFile file : files) {
            if (file == null || file.isEmpty()) continue;
            if (file.getSize() > MAX_IMAGE_BYTES) {
                throw new RuntimeException("Each attachment must be 5 MB or smaller");
            }
            String contentType = file.getContentType();
            // image/svg+xml and other XML-based "images" can carry active scripts;
            // uploads are served same-origin, so reject them for everyone.
            boolean svgLike = contentType != null
                    && (contentType.toLowerCase().contains("svg")
                            || contentType.toLowerCase().contains("+xml"));
            boolean isImage = contentType != null
                    && contentType.startsWith("image/") && !svgLike;
            // Users may attach images only; admins may also attach other files (PDF, docs)
            // — but no one may attach XML-based files (stored-XSS risk).
            if (svgLike || (!isAdmin && !isImage)) {
                throw new RuntimeException("Only image attachments are supported (PNG, JPEG, WEBP)");
            }
            try {
                String ext = "";
                String originalName = file.getOriginalFilename();
                if (originalName != null && originalName.contains(".")) {
                    String candidate = originalName.substring(originalName.lastIndexOf("."));
                    if (candidate.length() > 1 && candidate.length() <= 8) ext = candidate;
                }
                String filename = "msg-" + message.getId() + "-" + UUID.randomUUID().toString().substring(0, 8) + ext;
                Path target = UPLOAD_DIR.resolve(filename);
                Files.copy(file.getInputStream(), target, StandardCopyOption.REPLACE_EXISTING);
                String url = "/api/uploads/support/" + filename;
                attachmentRepo.save(SupportAttachment.builder()
                        .message(message)
                        .url(url)
                        .originalName(originalName != null ? originalName : "file")
                        .mimeType(contentType)
                        .sizeBytes(file.getSize())
                        .build());
            } catch (IOException e) {
                throw new RuntimeException("Failed to save attachment", e);
            }
        }
    }

    // ------------------------------------------------------------------
    // Mapping
    // ------------------------------------------------------------------

    private TicketDto toDto(SupportTicket t) {
        return TicketDto.builder()
                .id(t.getId())
                .ticketId(t.getTicketId())
                .title(t.getTitle())
                .category(t.getCategory())
                .priority(t.getPriority().name())
                .status(t.getStatus().name())
                .description(t.getDescription())
                .browserInfo(t.getBrowserInfo())
                .pageUrl(t.getPageUrl())
                .platformVersion(t.getPlatformVersion())
                .userEmail(t.getUserEmail())
                .assignedAdminName(t.getAssignedAdminName())
                .lastReplyAuthor(t.getLastReplyAuthor())
                .lastReplyRole(t.getLastReplyRole())
                .createdAt(t.getCreatedAt())
                .updatedAt(t.getUpdatedAt())
                .lastReplyAt(t.getLastReplyAt())
                .closedAt(t.getClosedAt())
                .replyCount(messageRepo.countByTicket(t))
                .build();
    }

    private TicketDto toDetailDto(SupportTicket t, boolean withNotes) {
        TicketDto dto = toDto(t);
        List<SupportMessage> messages = messageRepo.findByTicketOrderByCreatedAtAsc(t);
        dto.setMessages(messages.stream().map(this::toMessageDto).collect(Collectors.toList()));
        if (withNotes) {
            dto.setNotes(noteRepo.findByTicketOrderByCreatedAtAsc(t).stream()
                    .map(this::toNoteDto).collect(Collectors.toList()));
        } else {
            dto.setNotes(List.of());
        }
        return dto;
    }

    private MessageDto toMessageDto(SupportMessage m) {
        List<SupportAttachment> atts = attachmentRepo.findByMessage(m);
        return MessageDto.builder()
                .id(m.getId())
                .senderName(m.getSender().getFullName())
                .senderRole(m.getSenderRole())
                .body(m.getBody())
                .createdAt(m.getCreatedAt())
                .attachments(atts.stream().map(a -> AttachmentDto.builder()
                        .id(a.getId())
                        .url(a.getUrl())
                        .originalName(a.getOriginalName())
                        .mimeType(a.getMimeType())
                        .sizeBytes(a.getSizeBytes())
                        .build()).collect(Collectors.toList()))
                .build();
    }

    private NoteDto toNoteDto(SupportNote n) {
        return NoteDto.builder()
                .id(n.getId())
                .adminName(n.getAdmin().getFullName())
                .body(n.getBody())
                .createdAt(n.getCreatedAt())
                .build();
    }

    private NotificationDto toNotificationDto(SupportNotification n) {
        return NotificationDto.builder()
                .id(n.getId())
                .type(n.getType())
                .title(n.getTitle())
                .body(n.getBody())
                .ticketId(n.getTicketId())
                .read(n.getRead())
                .createdAt(n.getCreatedAt())
                .build();
    }

    private String truncate(String s, int max) {
        if (s == null) return null;
        return s.length() <= max ? s : s.substring(0, max);
    }
}
