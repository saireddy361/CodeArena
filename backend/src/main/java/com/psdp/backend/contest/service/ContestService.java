package com.psdp.backend.contest.service;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ThreadLocalRandom;
import java.util.stream.Collectors;

import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.psdp.backend.contest.dto.ContestDtos;
import com.psdp.backend.contest.dto.ContestDtos.AddProblemsRequest;
import com.psdp.backend.contest.dto.ContestDtos.ContestProblemDto;
import com.psdp.backend.contest.dto.ContestDtos.ContestSubmitRequest;
import com.psdp.backend.contest.dto.ContestDtos.ContestSubmitResponse;
import com.psdp.backend.contest.dto.ContestDtos.CreateRoomRequest;
import com.psdp.backend.contest.dto.ContestDtos.InviteRequest;
import com.psdp.backend.contest.dto.ContestDtos.InviteResponse;
import com.psdp.backend.contest.dto.ContestDtos.JoinRoomRequest;
import com.psdp.backend.contest.dto.ContestDtos.LeaderboardEntry;
import com.psdp.backend.contest.dto.ContestDtos.ParticipantDto;
import com.psdp.backend.contest.dto.ContestDtos.RoomDetail;
import com.psdp.backend.contest.dto.ContestDtos.RoomSummary;
import com.psdp.backend.contest.dto.ContestDtos.UpdateRoomRequest;
import com.psdp.backend.contest.dto.ContestDtos.ViolationRequest;
import com.psdp.backend.contest.dto.ContestDtos.ViolationResponse;
import com.psdp.backend.dto.ProblemRequest;
import com.psdp.backend.dto.TestCaseDto;
import com.psdp.backend.contest.entity.ContestParticipant;
import com.psdp.backend.contest.entity.ContestRoom;
import com.psdp.backend.contest.entity.ContestRoomProblem;
import com.psdp.backend.contest.entity.ContestSubmission;
import com.psdp.backend.contest.entity.ContestViolation;
import com.psdp.backend.contest.entity.RoomStatus;
import com.psdp.backend.contest.entity.RoomType;
import com.psdp.backend.contest.repository.ContestParticipantRepository;
import com.psdp.backend.contest.repository.ContestRoomProblemRepository;
import com.psdp.backend.contest.repository.ContestRoomRepository;
import com.psdp.backend.contest.repository.ContestSubmissionRepository;
import com.psdp.backend.contest.repository.ContestViolationRepository;
import com.psdp.backend.entity.Difficulty;
import com.psdp.backend.entity.Problem;
import com.psdp.backend.entity.Role;
import com.psdp.backend.entity.SubmissionStatus;
import com.psdp.backend.entity.TestCase;
import com.psdp.backend.entity.User;
import com.psdp.backend.execution.JudgeResult;
import com.psdp.backend.repository.ProblemRepository;
import com.psdp.backend.repository.TestCaseRepository;
import com.psdp.backend.repository.UserRepository;
import com.psdp.backend.service.EmailService;
import com.psdp.backend.service.JudgeService;
import com.psdp.backend.service.ProblemService;

@Service
@Transactional
public class ContestService {
    private static final SecureRandom RNG = new SecureRandom();

    private final ContestRoomRepository roomRepo;
    private final ContestRoomProblemRepository roomProblemRepo;
    private final ContestParticipantRepository participantRepo;
    private final ContestSubmissionRepository submissionRepo;
    private final ContestViolationRepository violationRepo;
    private final ProblemRepository problemRepo;
    private final TestCaseRepository testCaseRepo;
    private final UserRepository userRepo;
    private final JudgeService judgeService;
    private final ProblemService problemService;
    private final EmailService emailService;

    public ContestService(
            ContestRoomRepository roomRepo,
            ContestRoomProblemRepository roomProblemRepo,
            ContestParticipantRepository participantRepo,
            ContestSubmissionRepository submissionRepo,
            ContestViolationRepository violationRepo,
            ProblemRepository problemRepo,
            TestCaseRepository testCaseRepo,
            UserRepository userRepo,
            JudgeService judgeService,
            ProblemService problemService,
            EmailService emailService) {
        this.roomRepo = roomRepo;
        this.roomProblemRepo = roomProblemRepo;
        this.participantRepo = participantRepo;
        this.submissionRepo = submissionRepo;
        this.violationRepo = violationRepo;
        this.problemRepo = problemRepo;
        this.testCaseRepo = testCaseRepo;
        this.userRepo = userRepo;
        this.judgeService = judgeService;
        this.problemService = problemService;
        this.emailService = emailService;
    }

    /* ---------- queries ---------- */

    public List<RoomSummary> listBrowse() {
        User me = currentUserOrNull();
        // Admins see every room (moderation view)
        if (me != null && me.getRole() == Role.ADMIN) {
            return roomRepo.findAllByOrderByCreatedAtDesc().stream()
                    .map(r -> toSummary(r, me))
                    .collect(Collectors.toList());
        }
        List<ContestRoom> rooms = roomRepo.findByRoomTypeAndStatusInOrderByCreatedAtDesc(
                RoomType.PUBLIC,
                List.of(RoomStatus.SCHEDULED, RoomStatus.RUNNING, RoomStatus.COMPLETED, RoomStatus.DRAFT));
        // Also include my private rooms
        if (me != null) {
            List<ContestRoom> mine = roomRepo.findByCreatorIdOrderByCreatedAtDesc(me.getId());
            for (ContestRoom r : mine) {
                if (r.getRoomType() == RoomType.PRIVATE && rooms.stream().noneMatch(x -> x.getId().equals(r.getId()))) {
                    rooms.add(r);
                }
            }
            // Rooms I joined
            for (ContestParticipant p : participantRepo.findByUserIdOrderByJoinedAtDesc(me.getId())) {
                ContestRoom r = p.getRoom();
                if (rooms.stream().noneMatch(x -> x.getId().equals(r.getId()))) {
                    rooms.add(r);
                }
            }
        }
        return rooms.stream().map(r -> toSummary(r, me)).collect(Collectors.toList());
    }

    public List<RoomSummary> listMine() {
        User me = currentUser();
        return roomRepo.findByCreatorIdOrderByCreatedAtDesc(me.getId()).stream()
                .map(r -> toSummary(r, me))
                .collect(Collectors.toList());
    }

    public List<RoomSummary> listAllAdmin() {
        requireAdmin();
        User me = currentUser();
        return roomRepo.findAllByOrderByCreatedAtDesc().stream()
                .map(r -> toSummary(r, me))
                .collect(Collectors.toList());
    }

    public RoomDetail getRoom(Long id) {
        ContestRoom room = requireRoom(id);
        maybeAutoStart(room);
        maybeAutoEnd(room);
        room = requireRoom(id);
        User me = currentUser();
        return buildDetail(room, me, true);
    }

    public RoomDetail getByCode(String code) {
        ContestRoom room = roomRepo.findByRoomCodeIgnoreCase(code.trim())
                .orElseThrow(() -> new RuntimeException("Room not found"));
        maybeAutoStart(room);
        maybeAutoEnd(room);
        room = requireRoom(room.getId());
        User me = currentUser();
        return buildDetail(room, me, true);
    }

    /* ---------- create / update / delete ---------- */

    @Transactional
    public RoomSummary createRoom(CreateRoomRequest req) {
        User me = currentUser();
        if (req.getName() == null || req.getName().isBlank()) {
            throw new RuntimeException("Room name is required");
        }
        RoomType type = parseType(req.getRoomType());

        // Unique secret join code: custom, or auto-generated (default on).
        String secret = blankToNull(req.getAccessCode());
        boolean autoGen = req.getGenerateSecretCode() == null || Boolean.TRUE.equals(req.getGenerateSecretCode());
        if (secret == null && (type == RoomType.PRIVATE || autoGen)) {
            secret = generateSecretCode();
        }
        if (type == RoomType.PRIVATE && secret == null) {
            throw new RuntimeException("Private rooms require a secret join code");
        }

        if (req.getStartTime() != null && !req.getStartTime().isAfter(LocalDateTime.now().minusMinutes(1))) {
            // Allow "now" with 1-minute grace; past times rejected
            if (req.getStartTime().isBefore(LocalDateTime.now().minusMinutes(1))) {
                throw new RuntimeException("Scheduled start time must be in the future");
            }
        }

        ContestRoom room = ContestRoom.builder()
                .roomCode(generateRoomCode())
                .name(req.getName().trim())
                .description(req.getDescription())
                .creator(me)
                .roomType(type)
                .status(RoomStatus.DRAFT)
                .accessCode(secret)
                .durationMinutes(nz(req.getDurationMinutes(), 60))
                .maxParticipants(nz(req.getMaxParticipants(), 100))
                .winnerCount(nz(req.getWinnerCount(), 3))
                .allowLateJoin(req.getAllowLateJoin() == null || req.getAllowLateJoin())
                .showLeaderboardLive(req.getShowLeaderboardLive() == null || req.getShowLeaderboardLive())
                .fullscreenMode(req.getFullscreenMode() == null || req.getFullscreenMode())
                .antiCheatEnabled(req.getAntiCheatEnabled() == null || req.getAntiCheatEnabled())
                .autoSubmitOnEnd(req.getAutoSubmitOnEnd() == null || req.getAutoSubmitOnEnd())
                .allowedLanguages(req.getAllowedLanguages() != null && !req.getAllowedLanguages().isBlank()
                        ? req.getAllowedLanguages()
                        : "Java,Python,C++,C,JavaScript")
                .startTime(req.getStartTime())
                .endTime(req.getEndTime())
                .build();

        if (req.getStartTime() != null && req.getStartTime().isAfter(LocalDateTime.now())) {
            room.setStatus(RoomStatus.SCHEDULED);
        }

        room = roomRepo.save(room);

        // Host is NOT a participant — they manage the room only.
        // They may join later via /join if they want to compete.

        if (req.getProblemIds() != null) {
            addProblemsInternal(room, req.getProblemIds(), req.getProblemPoints());
        }

        return toSummary(room, me);
    }

    @Transactional
    public RoomSummary updateRoom(Long id, UpdateRoomRequest req) {
        ContestRoom room = requireRoom(id);
        User me = currentUser();
        requireCreatorOrAdmin(room, me);
        if (room.getStatus() == RoomStatus.RUNNING || room.getStatus() == RoomStatus.COMPLETED) {
            throw new RuntimeException("Cannot edit a running or completed contest");
        }
        if (req.getName() != null && !req.getName().isBlank()) room.setName(req.getName().trim());
        if (req.getDescription() != null) room.setDescription(req.getDescription());
        if (req.getAccessCode() != null) room.setAccessCode(blankToNull(req.getAccessCode()));
        if (req.getDurationMinutes() != null) room.setDurationMinutes(req.getDurationMinutes());
        if (req.getMaxParticipants() != null) room.setMaxParticipants(req.getMaxParticipants());
        if (req.getWinnerCount() != null) room.setWinnerCount(req.getWinnerCount());
        if (req.getAllowLateJoin() != null) room.setAllowLateJoin(req.getAllowLateJoin());
        if (req.getShowLeaderboardLive() != null) room.setShowLeaderboardLive(req.getShowLeaderboardLive());
        if (req.getFullscreenMode() != null) room.setFullscreenMode(req.getFullscreenMode());
        if (req.getAntiCheatEnabled() != null) room.setAntiCheatEnabled(req.getAntiCheatEnabled());
        if (req.getAutoSubmitOnEnd() != null) room.setAutoSubmitOnEnd(req.getAutoSubmitOnEnd());
        if (req.getAllowedLanguages() != null) room.setAllowedLanguages(req.getAllowedLanguages());
        if (req.getStartTime() != null) {
            if (req.getStartTime().isBefore(LocalDateTime.now().minusMinutes(1))) {
                throw new RuntimeException("Scheduled start time must be in the future");
            }
            room.setStartTime(req.getStartTime());
            if ((room.getStatus() == RoomStatus.DRAFT || room.getStatus() == RoomStatus.SCHEDULED)
                    && req.getStartTime().isAfter(LocalDateTime.now())) {
                room.setStatus(RoomStatus.SCHEDULED);
            }
        }
        if (req.getEndTime() != null) room.setEndTime(req.getEndTime());
        room = roomRepo.save(room);
        return toSummary(room, me);
    }

    @Transactional
    public RoomSummary regenerateSecret(Long id) {
        ContestRoom room = requireRoom(id);
        User me = currentUser();
        requireCreatorOrAdmin(room, me);
        if (room.getStatus() == RoomStatus.COMPLETED) {
            throw new RuntimeException("Cannot change secret on a completed contest");
        }
        room.setAccessCode(generateSecretCode());
        // Private rooms always keep a secret; public rooms also get one for invite-only entry
        room = roomRepo.save(room);
        return toSummary(room, me);
    }

    /**
     * Email beautiful HTML invites with room code + secret join code to
     * registered participants and/or an explicit email list.
     */
    @Transactional
    public InviteResponse invite(Long roomId, InviteRequest req) {
        ContestRoom room = requireRoom(roomId);
        User me = currentUser();
        requireCreatorOrAdmin(room, me);
        if (room.getStatus() == RoomStatus.COMPLETED) {
            throw new RuntimeException("Contest already completed");
        }

        // Ensure a secret exists so invites always include one
        if (room.getAccessCode() == null || room.getAccessCode().isBlank()) {
            room.setAccessCode(generateSecretCode());
            room = roomRepo.save(room);
        }

        boolean includeParticipants = req == null || req.getIncludeParticipants() == null
                || Boolean.TRUE.equals(req.getIncludeParticipants());
        boolean reminder = req != null && Boolean.TRUE.equals(req.getReminder());
        String message = req != null ? req.getMessage() : null;

        // email -> display name
        Map<String, String> recipients = new LinkedHashMap<>();
        if (includeParticipants) {
            for (ContestParticipant p :
                    participantRepo.findByRoomIdOrderByScoreDescTotalTimeSecondsAscJoinedAtAsc(roomId)) {
                User u = p.getUser();
                if (u.getEmail() != null && !u.getEmail().isBlank()) {
                    recipients.put(u.getEmail().trim().toLowerCase(Locale.ROOT), u.getFullName());
                }
            }
        }
        if (req != null && req.getEmails() != null) {
            for (String raw : req.getEmails()) {
                if (raw == null || raw.isBlank()) continue;
                String email = raw.trim().toLowerCase(Locale.ROOT);
                if (!email.contains("@")) continue;
                recipients.putIfAbsent(email, guessName(email));
            }
        }

        if (recipients.isEmpty()) {
            throw new RuntimeException(
                    "No recipients. Add emails or wait for participants to register, then try again.");
        }

        List<String> sentTo = new ArrayList<>();
        List<String> failedTo = new ArrayList<>();
        String hostName = me.getFullName() != null ? me.getFullName() : "Host";

        for (Map.Entry<String, String> e : recipients.entrySet()) {
            try {
                emailService.sendContestInvite(
                        e.getKey(),
                        e.getValue(),
                        room.getName(),
                        room.getRoomCode(),
                        room.getAccessCode(),
                        hostName,
                        room.getStartTime(),
                        room.getDurationMinutes(),
                        message,
                        reminder);
                sentTo.add(e.getKey());
            } catch (Exception ex) {
                failedTo.add(e.getKey());
            }
        }

        return InviteResponse.builder()
                .sent(sentTo.size())
                .failed(failedTo.size())
                .sentTo(sentTo)
                .failedTo(failedTo)
                .secretCode(room.getAccessCode())
                .roomCode(room.getRoomCode())
                .build();
    }

    /**
     * Called by the scheduler — starts all SCHEDULED rooms whose startTime has passed.
     * @return number of rooms started
     */
    @Transactional
    public int autoStartDueRooms() {
        LocalDateTime now = LocalDateTime.now();
        List<ContestRoom> due = roomRepo.findByStatusAndStartTimeLessThanEqual(RoomStatus.SCHEDULED, now);
        int started = 0;
        for (ContestRoom room : due) {
            if (tryAutoStart(room)) {
                started++;
            }
        }
        return started;
    }

    @Transactional
    public void deleteRoom(Long id) {
        ContestRoom room = requireRoom(id);
        User me = currentUser();
        requireCreatorOrAdmin(room, me);
        // cascade manually
        violationRepo.findByRoomIdOrderByCreatedAtDesc(id).forEach(violationRepo::delete);
        submissionRepo.findByRoomIdOrderBySubmittedAtDesc(id).forEach(submissionRepo::delete);
        roomProblemRepo.findByRoomIdOrderBySortOrderAscIdAsc(id).forEach(roomProblemRepo::delete);
        participantRepo.findByRoomIdOrderByScoreDescTotalTimeSecondsAscJoinedAtAsc(id)
                .forEach(participantRepo::delete);
        roomRepo.delete(room);
    }

    /* ---------- problems ---------- */

    @Transactional
    public RoomDetail addProblems(Long roomId, AddProblemsRequest req) {
        ContestRoom room = requireRoom(roomId);
        User me = currentUser();
        requireCreatorOrAdmin(room, me);
        if (room.getStatus() == RoomStatus.COMPLETED) {
            throw new RuntimeException("Contest already completed");
        }
        addProblemsInternal(room, req.getProblemIds(), req.getProblemPoints());
        return buildDetail(room, me, true);
    }

    /**
     * Create a full problem (same fields as admin create) and attach to this room.
     */
    @Transactional
    public RoomDetail addCustomProblem(Long roomId, ProblemRequest req) {
        ContestRoom room = requireRoom(roomId);
        User me = currentUser();
        requireCreatorOrAdmin(room, me);
        if (room.getStatus() == RoomStatus.COMPLETED) {
            throw new RuntimeException("Contest already completed");
        }
        if (req.getTitle() == null || req.getTitle().isBlank()) {
            throw new RuntimeException("Title is required");
        }
        if (req.getDescription() == null || req.getDescription().isBlank()) {
            throw new RuntimeException("Description is required");
        }
        if (req.getDifficulty() == null) {
            req.setDifficulty(Difficulty.EASY);
        }

        Problem p = new Problem();
        problemService.applyRequest(p, req);
        p = problemRepo.save(p);
        saveProblemTestCases(p, req);

        int order = (int) roomProblemRepo.countByRoomId(roomId);
        int pts = req.getPoints() != null
                ? req.getPoints()
                : (p.getPoints() != null ? p.getPoints() : 100);
        roomProblemRepo.save(ContestRoomProblem.builder()
                .room(room)
                .problem(p)
                .points(pts)
                .sortOrder(order)
                .build());

        return buildDetail(room, me, true);
    }

    private void saveProblemTestCases(Problem problem, ProblemRequest request) {
        if (request.getSampleTests() != null) {
            for (TestCaseDto tc : request.getSampleTests()) {
                if (tc == null) continue;
                testCaseRepo.save(TestCase.builder()
                        .problem(problem)
                        .input(tc.getInput() != null ? tc.getInput() : "")
                        .expectedOutput(tc.getExpectedOutput() != null ? tc.getExpectedOutput() : "")
                        .hidden(false)
                        .build());
            }
        }
        if (request.getHiddenTests() != null) {
            for (TestCaseDto tc : request.getHiddenTests()) {
                if (tc == null) continue;
                testCaseRepo.save(TestCase.builder()
                        .problem(problem)
                        .input(tc.getInput() != null ? tc.getInput() : "")
                        .expectedOutput(tc.getExpectedOutput() != null ? tc.getExpectedOutput() : "")
                        .hidden(true)
                        .build());
            }
        }
        // Fallback: at least one sample from sampleInput/sampleOutput
        boolean hasSamples = request.getSampleTests() != null && !request.getSampleTests().isEmpty();
        if (!hasSamples && request.getSampleInput() != null) {
            testCaseRepo.save(TestCase.builder()
                    .problem(problem)
                    .input(request.getSampleInput())
                    .expectedOutput(request.getSampleOutput() != null ? request.getSampleOutput() : "")
                    .hidden(false)
                    .build());
        }
    }

    @Transactional
    public void removeProblem(Long roomId, Long problemId) {
        ContestRoom room = requireRoom(roomId);
        requireCreatorOrAdmin(room, currentUser());
        roomProblemRepo.deleteByRoomIdAndProblemId(roomId, problemId);
    }

    /* ---------- join / leave ---------- */

    @Transactional
    public RoomDetail join(JoinRoomRequest req) {
        if (req.getRoomCode() == null || req.getRoomCode().isBlank()) {
            throw new RuntimeException("Room code is required");
        }
        ContestRoom room = roomRepo.findByRoomCodeIgnoreCase(req.getRoomCode().trim())
                .orElseThrow(() -> new RuntimeException("Room not found"));
        maybeAutoStart(room);
        maybeAutoEnd(room);
        room = requireRoom(room.getId());
        User me = currentUser();

        if (room.getStatus() == RoomStatus.COMPLETED) {
            throw new RuntimeException("Contest has already ended");
        }
        if (room.getStatus() == RoomStatus.RUNNING && Boolean.FALSE.equals(room.getAllowLateJoin())) {
            if (!participantRepo.existsByRoomIdAndUserId(room.getId(), me.getId())) {
                throw new RuntimeException("Late join is not allowed for this contest");
            }
        }
        // Host and platform admins manage contests — they never join as participants
        if (room.getCreator().getId().equals(me.getId())) {
            throw new RuntimeException(
                    "Room creators cannot join as participants. Share the room code with contestants.");
        }
        if (me.getRole() == Role.ADMIN) {
            throw new RuntimeException(
                    "Admins cannot join contests as participants. Open the room to start, end, or delete it.");
        }

        // Secret join code required whenever the room has one (private or invite-only public)
        String expected = room.getAccessCode();
        if (expected != null && !expected.isBlank()) {
            String given = req.getAccessCode() != null ? req.getAccessCode().trim() : "";
            if (!expected.equalsIgnoreCase(given)) {
                throw new RuntimeException("Invalid secret join code");
            }
        }
        long count = participantRepo.countByRoomId(room.getId());
        if (!participantRepo.existsByRoomIdAndUserId(room.getId(), me.getId())
                && count >= room.getMaxParticipants()) {
            throw new RuntimeException("Room is full");
        }

        if (!participantRepo.existsByRoomIdAndUserId(room.getId(), me.getId())) {
            participantRepo.save(ContestParticipant.builder()
                    .room(room)
                    .user(me)
                    .build());
        }
        return buildDetail(room, me, true);
    }

    /* ---------- start / end ---------- */

    @Transactional
    public RoomDetail start(Long roomId) {
        ContestRoom room = requireRoom(roomId);
        User me = currentUser();
        requireCreatorOrAdmin(room, me);
        if (room.getStatus() == RoomStatus.COMPLETED) {
            throw new RuntimeException("Contest already completed");
        }
        if (roomProblemRepo.countByRoomId(roomId) == 0) {
            throw new RuntimeException("Add at least one problem before starting");
        }
        LocalDateTime now = LocalDateTime.now();
        room.setStatus(RoomStatus.RUNNING);
        room.setStartedAt(now);
        if (room.getDurationMinutes() != null && room.getDurationMinutes() > 0) {
            room.setEndTime(now.plusMinutes(room.getDurationMinutes()));
        }
        roomRepo.save(room);
        return buildDetail(room, me, true);
    }

    @Transactional
    public RoomDetail end(Long roomId) {
        ContestRoom room = requireRoom(roomId);
        User me = currentUser();
        requireCreatorOrAdmin(room, me);
        endRoom(room, "CREATOR_END");
        return buildDetail(requireRoom(roomId), me, true);
    }

    /* ---------- submit ---------- */

    @Transactional
    public ContestSubmitResponse submit(Long roomId, ContestSubmitRequest req) {
        ContestRoom room = requireRoom(roomId);
        maybeAutoEnd(room);
        room = requireRoom(roomId);
        User me = currentUser();

        ContestParticipant part = participantRepo.findByRoomIdAndUserId(roomId, me.getId())
                .orElseThrow(() -> new RuntimeException("Join the contest first"));
        if (Boolean.TRUE.equals(part.getFinished())) {
            throw new RuntimeException("You have already finished this contest");
        }
        if (room.getStatus() != RoomStatus.RUNNING) {
            throw new RuntimeException("Contest is not running");
        }
        if (room.getEndTime() != null && LocalDateTime.now().isAfter(room.getEndTime())) {
            endRoom(room, "TIME_UP");
            throw new RuntimeException("Contest time is over");
        }

        ContestRoomProblem link = roomProblemRepo.findByRoomIdAndProblemId(roomId, req.getProblemId())
                .orElseThrow(() -> new RuntimeException("Problem not in this contest"));
        Problem problem = link.getProblem();

        if (req.getSourceCode() == null || req.getSourceCode().isBlank()) {
            throw new RuntimeException("Source code is required");
        }
        String lang = req.getLanguage() != null ? req.getLanguage() : "Python";
        if (room.getAllowedLanguages() != null
                && !room.getAllowedLanguages().toLowerCase(Locale.ROOT)
                        .contains(lang.toLowerCase(Locale.ROOT))) {
            throw new RuntimeException("Language not allowed in this contest: " + lang);
        }

        JudgeResult result = judgeService.judge(problem.getId(), lang, req.getSourceCode());
        double memoryMb = 0.0;
        if (result.getMemory() != null) {
            memoryMb = Math.round((result.getMemory() / 1024.0) * 100.0) / 100.0;
        }

        boolean alreadySolved = submissionRepo.existsByRoomIdAndUserIdAndProblemIdAndStatus(
                roomId, me.getId(), problem.getId(), SubmissionStatus.ACCEPTED);

        int pointsAwarded = 0;
        boolean firstSolve = false;
        if (result.getStatus() == SubmissionStatus.ACCEPTED && !alreadySolved) {
            firstSolve = true;
            pointsAwarded = link.getPoints() != null ? link.getPoints() : 100;
            part.setScore((part.getScore() != null ? part.getScore() : 0) + pointsAwarded);
            part.setSolvedCount((part.getSolvedCount() != null ? part.getSolvedCount() : 0) + 1);
            long elapsed = 0;
            if (room.getStartedAt() != null) {
                elapsed = Math.max(0, Duration.between(room.getStartedAt(), LocalDateTime.now()).getSeconds());
            }
            part.setTotalTimeSeconds((part.getTotalTimeSeconds() != null ? part.getTotalTimeSeconds() : 0) + elapsed);
            // wrong attempts penalty (optional simple model: +5 min per prior wrong)
            long wrongs = submissionRepo.countByRoomIdAndUserIdAndProblemIdAndStatusNot(
                    roomId, me.getId(), problem.getId(), SubmissionStatus.ACCEPTED);
            part.setPenalty((part.getPenalty() != null ? part.getPenalty() : 0) + (int) (wrongs * 5));
            participantRepo.save(part);
        }

        ContestSubmission sub = ContestSubmission.builder()
                .room(room)
                .user(me)
                .problem(problem)
                .language(lang)
                .sourceCode(req.getSourceCode())
                .status(result.getStatus())
                .runtime(result.getRuntime())
                .memory(memoryMb)
                .passed(result.getPassed())
                .total(result.getTotal())
                .message(result.getMessage())
                .pointsAwarded(pointsAwarded)
                .build();
        sub = submissionRepo.save(sub);

        return ContestSubmitResponse.builder()
                .submissionId(sub.getId())
                .status(sub.getStatus())
                .passed(sub.getPassed())
                .total(sub.getTotal())
                .message(sub.getMessage())
                .runtime(sub.getRuntime())
                .memory(sub.getMemory())
                .pointsAwarded(pointsAwarded)
                .totalScore(part.getScore())
                .firstSolve(firstSolve)
                .build();
    }

    /* ---------- leaderboard / winners ---------- */

    public List<LeaderboardEntry> leaderboard(Long roomId) {
        ContestRoom room = requireRoom(roomId);
        maybeAutoEnd(room);
        room = requireRoom(roomId);
        User me = currentUserOrNull();

        boolean creator = me != null && room.getCreator().getId().equals(me.getId());
        boolean admin = me != null && me.getRole() == Role.ADMIN;
        if (room.getStatus() == RoomStatus.RUNNING
                && Boolean.FALSE.equals(room.getShowLeaderboardLive())
                && !creator && !admin) {
            throw new RuntimeException("Leaderboard is hidden until the contest ends");
        }

        List<ContestParticipant> list =
                participantRepo.findByRoomIdOrderByScoreDescTotalTimeSecondsAscJoinedAtAsc(roomId);
        List<LeaderboardEntry> out = new ArrayList<>();
        int rank = 1;
        for (ContestParticipant p : list) {
            out.add(LeaderboardEntry.builder()
                    .rank(rank++)
                    .userId(p.getUser().getId())
                    .fullName(p.getUser().getFullName())
                    .score(p.getScore())
                    .solvedCount(p.getSolvedCount())
                    .totalTimeSeconds(p.getTotalTimeSeconds())
                    .penalty(p.getPenalty())
                    .violationCount(p.getViolationCount())
                    .finished(p.getFinished())
                    .finishReason(p.getFinishReason())
                    .build());
        }
        return out;
    }

    public List<LeaderboardEntry> winners(Long roomId) {
        ContestRoom room = requireRoom(roomId);
        if (room.getStatus() != RoomStatus.COMPLETED) {
            // still allow preview for creator
            User me = currentUser();
            if (!room.getCreator().getId().equals(me.getId()) && me.getRole() != Role.ADMIN) {
                throw new RuntimeException("Winners available after contest ends");
            }
        }
        int n = room.getWinnerCount() != null ? room.getWinnerCount() : 3;
        return leaderboard(roomId).stream().limit(Math.max(1, n)).collect(Collectors.toList());
    }

    /* ---------- anti-cheat ---------- */

    @Transactional
    public ViolationResponse reportViolation(Long roomId, ViolationRequest req) {
        ContestRoom room = requireRoom(roomId);
        User me = currentUser();
        ContestParticipant part = participantRepo.findByRoomIdAndUserId(roomId, me.getId())
                .orElseThrow(() -> new RuntimeException("Not a participant"));

        if (room.getStatus() != RoomStatus.RUNNING || Boolean.TRUE.equals(part.getFinished())) {
            return ViolationResponse.builder()
                    .violationCount(part.getViolationCount())
                    .autoSubmitted(false)
                    .message("Contest not active")
                    .build();
        }
        if (!Boolean.TRUE.equals(room.getAntiCheatEnabled())) {
            return ViolationResponse.builder()
                    .violationCount(0)
                    .autoSubmitted(false)
                    .message("Anti-cheat disabled")
                    .build();
        }

        violationRepo.save(ContestViolation.builder()
                .room(room)
                .user(me)
                .type(req.getType() != null ? req.getType() : "OTHER")
                .detail(req.getDetail())
                .build());

        int count = (part.getViolationCount() != null ? part.getViolationCount() : 0) + 1;
        part.setViolationCount(count);
        participantRepo.save(part);

        if (count >= 2) {
            finishParticipant(part, "ANTI_CHEAT");
            return ViolationResponse.builder()
                    .violationCount(count)
                    .autoSubmitted(true)
                    .message("Second violation — contest auto-submitted.")
                    .build();
        }

        return ViolationResponse.builder()
                .violationCount(count)
                .autoSubmitted(false)
                .message("Warning! You left the contest window. One more violation will auto-submit.")
                .build();
    }

    @Transactional
    public void finishSelf(Long roomId, String reason) {
        ContestRoom room = requireRoom(roomId);
        User me = currentUser();
        ContestParticipant part = participantRepo.findByRoomIdAndUserId(roomId, me.getId())
                .orElseThrow(() -> new RuntimeException("Not a participant"));
        if (Boolean.TRUE.equals(part.getFinished())) return;
        finishParticipant(part, reason != null ? reason : "LEFT");
        // If auto end and all finished, optional — skip for now
        if (room.getStatus() == RoomStatus.RUNNING
                && Boolean.TRUE.equals(room.getAutoSubmitOnEnd())
                && room.getEndTime() != null
                && LocalDateTime.now().isAfter(room.getEndTime())) {
            endRoom(room, "TIME_UP");
        }
    }

    /* ---------- helpers ---------- */

    private void addProblemsInternal(ContestRoom room, List<Long> ids, Map<Long, Integer> pointsMap) {
        if (ids == null || ids.isEmpty()) return;
        int order = (int) roomProblemRepo.countByRoomId(room.getId());
        for (Long pid : ids) {
            if (pid == null || roomProblemRepo.existsByRoomIdAndProblemId(room.getId(), pid)) continue;
            Problem p = problemRepo.findById(pid)
                    .orElseThrow(() -> new RuntimeException("Problem not found: " + pid));
            int pts = 100;
            if (pointsMap != null && pointsMap.get(pid) != null) pts = pointsMap.get(pid);
            else if (p.getPoints() != null) pts = p.getPoints();
            roomProblemRepo.save(ContestRoomProblem.builder()
                    .room(room)
                    .problem(p)
                    .points(pts)
                    .sortOrder(order++)
                    .build());
        }
    }

    private void maybeAutoEnd(ContestRoom room) {
        if (room.getStatus() == RoomStatus.RUNNING
                && room.getEndTime() != null
                && LocalDateTime.now().isAfter(room.getEndTime())
                && Boolean.TRUE.equals(room.getAutoSubmitOnEnd())) {
            endRoom(room, "TIME_UP");
        }
    }

    /** Start a SCHEDULED room when its startTime has arrived (on demand + via scheduler). */
    private void maybeAutoStart(ContestRoom room) {
        if (room.getStatus() != RoomStatus.SCHEDULED) return;
        if (room.getStartTime() == null) return;
        if (LocalDateTime.now().isBefore(room.getStartTime())) return;
        tryAutoStart(room);
    }

    /**
     * Transition SCHEDULED → RUNNING if the room is ready.
     * Skips rooms with zero problems (stays SCHEDULED so host can fix).
     */
    private boolean tryAutoStart(ContestRoom room) {
        if (room.getStatus() != RoomStatus.SCHEDULED) return false;
        if (room.getStartTime() == null || LocalDateTime.now().isBefore(room.getStartTime())) {
            return false;
        }
        if (roomProblemRepo.countByRoomId(room.getId()) == 0) {
            return false;
        }
        LocalDateTime now = LocalDateTime.now();
        room.setStatus(RoomStatus.RUNNING);
        room.setStartedAt(now);
        if (room.getDurationMinutes() != null && room.getDurationMinutes() > 0) {
            room.setEndTime(now.plusMinutes(room.getDurationMinutes()));
        }
        roomRepo.save(room);
        return true;
    }

    @Transactional
    protected void endRoom(ContestRoom room, String reason) {
        if (room.getStatus() == RoomStatus.COMPLETED) return;
        room.setStatus(RoomStatus.COMPLETED);
        room.setCompletedAt(LocalDateTime.now());
        roomRepo.save(room);
        for (ContestParticipant p :
                participantRepo.findByRoomIdOrderByScoreDescTotalTimeSecondsAscJoinedAtAsc(room.getId())) {
            if (!Boolean.TRUE.equals(p.getFinished())) {
                finishParticipant(p, reason);
            }
        }
    }

    private void finishParticipant(ContestParticipant part, String reason) {
        part.setFinished(true);
        part.setFinishReason(reason);
        part.setFinishedAt(LocalDateTime.now());
        participantRepo.save(part);
    }

    private RoomDetail buildDetail(ContestRoom room, User me, boolean includeProblemBodies) {
        boolean creator = me != null && room.getCreator().getId().equals(me.getId());
        boolean admin = me != null && me.getRole() == Role.ADMIN;
        boolean participant = me != null && participantRepo.existsByRoomIdAndUserId(room.getId(), me.getId());
        boolean runningOrDone = room.getStatus() == RoomStatus.RUNNING
                || room.getStatus() == RoomStatus.COMPLETED;
        boolean canSeeProblems = creator || admin || (participant && runningOrDone);

        List<ContestProblemDto> problems = new ArrayList<>();
        if (canSeeProblems || room.getStatus() == RoomStatus.DRAFT || room.getStatus() == RoomStatus.SCHEDULED) {
            // Lobby can see count/titles; full body only when running/creator
            boolean full = includeProblemBodies && (creator || admin || (participant && runningOrDone));
            boolean titlesOnly = participant && !runningOrDone && !creator;
            for (ContestRoomProblem link :
                    roomProblemRepo.findByRoomIdOrderBySortOrderAscIdAsc(room.getId())) {
                Problem p = link.getProblem();
                boolean solved = me != null && submissionRepo.existsByRoomIdAndUserIdAndProblemIdAndStatus(
                        room.getId(), me.getId(), p.getId(), SubmissionStatus.ACCEPTED);
                ContestProblemDto.ContestProblemDtoBuilder b = ContestProblemDto.builder()
                        .linkId(link.getId())
                        .problemId(p.getId())
                        .title(p.getTitle())
                        .difficulty(p.getDifficulty())
                        .points(link.getPoints())
                        .sortOrder(link.getSortOrder())
                        .solvedByMe(solved);
                if (full) {
                    b.description(p.getDescription())
                            .inputFormat(p.getInputFormat())
                            .outputFormat(p.getOutputFormat())
                            .constraints(p.getConstraints())
                            .sampleInput(p.getSampleInput())
                            .sampleOutput(p.getSampleOutput())
                            .topics(p.getTopics())
                            .starterCodeJava(p.getStarterCodeJava())
                            .starterCodePython(p.getStarterCodePython())
                            .starterCodeCpp(p.getStarterCodeCpp())
                            .starterCodeC(p.getStarterCodeC())
                            .starterCodeJavascript(p.getStarterCodeJavascript());
                } else if (titlesOnly) {
                    // only meta
                } else if (creator || admin) {
                    b.description(p.getDescription());
                }
                problems.add(b.build());
            }
        }

        List<ParticipantDto> participants = new ArrayList<>();
        int rank = 1;
        ParticipantDto meDto = null;
        for (ContestParticipant p :
                participantRepo.findByRoomIdOrderByScoreDescTotalTimeSecondsAscJoinedAtAsc(room.getId())) {
            ParticipantDto dto = ParticipantDto.builder()
                    .userId(p.getUser().getId())
                    .fullName(p.getUser().getFullName())
                    .score(p.getScore())
                    .solvedCount(p.getSolvedCount())
                    .totalTimeSeconds(p.getTotalTimeSeconds())
                    .penalty(p.getPenalty())
                    .violationCount(p.getViolationCount())
                    .finished(p.getFinished())
                    .finishReason(p.getFinishReason())
                    .rank(rank++)
                    .build();
            participants.add(dto);
            if (me != null && p.getUser().getId().equals(me.getId())) meDto = dto;
        }

        return RoomDetail.builder()
                .room(toSummary(room, me))
                .problems(problems)
                .participants(participants)
                .me(meDto)
                .build();
    }

    private RoomSummary toSummary(ContestRoom room, User me) {
        boolean isCreator = me != null && room.getCreator().getId().equals(me.getId());
        boolean isAdmin = me != null && me.getRole() == Role.ADMIN;
        boolean isPart = me != null && participantRepo.existsByRoomIdAndUserId(room.getId(), me.getId());
        long remaining = -1;
        if (room.getStatus() == RoomStatus.RUNNING && room.getEndTime() != null) {
            remaining = Math.max(0, Duration.between(LocalDateTime.now(), room.getEndTime()).getSeconds());
        }
        Long secondsUntilStart = null;
        if (room.getStatus() == RoomStatus.SCHEDULED && room.getStartTime() != null) {
            secondsUntilStart = Math.max(0,
                    Duration.between(LocalDateTime.now(), room.getStartTime()).getSeconds());
        }
        boolean hasSecret = room.getAccessCode() != null && !room.getAccessCode().isBlank();
        return RoomSummary.builder()
                .id(room.getId())
                .roomCode(room.getRoomCode())
                .name(room.getName())
                .description(room.getDescription())
                .roomType(room.getRoomType())
                .status(room.getStatus())
                .creatorName(room.getCreator().getFullName())
                .creatorId(room.getCreator().getId())
                .durationMinutes(room.getDurationMinutes())
                .maxParticipants(room.getMaxParticipants())
                .winnerCount(room.getWinnerCount())
                .participantCount((int) participantRepo.countByRoomId(room.getId()))
                .problemCount((int) roomProblemRepo.countByRoomId(room.getId()))
                .showLeaderboardLive(room.getShowLeaderboardLive())
                .antiCheatEnabled(room.getAntiCheatEnabled())
                .fullscreenMode(room.getFullscreenMode())
                .allowLateJoin(room.getAllowLateJoin())
                .allowedLanguages(room.getAllowedLanguages())
                .startTime(room.getStartTime())
                .endTime(room.getEndTime())
                .startedAt(room.getStartedAt())
                .completedAt(room.getCompletedAt())
                .createdAt(room.getCreatedAt())
                // Secret only for host / platform admin
                .accessCode(isCreator || isAdmin ? room.getAccessCode() : null)
                .requiresAccessCode(hasSecret)
                .isCreator(isCreator)
                .isAdmin(isAdmin)
                .isParticipant(isPart)
                .serverNowEpochMs(System.currentTimeMillis())
                .remainingSeconds(remaining)
                .secondsUntilStart(secondsUntilStart)
                .build();
    }

    private String generateRoomCode() {
        for (int i = 0; i < 12; i++) {
            int n = 100000 + RNG.nextInt(900000);
            String code = "CA-" + n;
            if (!roomRepo.existsByRoomCodeIgnoreCase(code)) return code;
        }
        return "CA-" + ThreadLocalRandom.current().nextInt(100000, 999999)
                + ThreadLocalRandom.current().nextInt(10, 99);
    }

    /** Unique secret join code, e.g. SK-7H3K9P */
    private String generateSecretCode() {
        final String alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
        for (int attempt = 0; attempt < 24; attempt++) {
            StringBuilder sb = new StringBuilder("SK-");
            for (int i = 0; i < 6; i++) {
                sb.append(alphabet.charAt(RNG.nextInt(alphabet.length())));
            }
            String code = sb.toString();
            if (!roomRepo.existsByAccessCodeIgnoreCase(code)) {
                return code;
            }
        }
        return "SK-" + Integer.toHexString(RNG.nextInt()).toUpperCase(Locale.ROOT);
    }

    private static String guessName(String email) {
        int at = email.indexOf('@');
        String local = at > 0 ? email.substring(0, at) : email;
        return local.replace('.', ' ').replace('_', ' ');
    }

    private ContestRoom requireRoom(Long id) {
        return roomRepo.findById(id).orElseThrow(() -> new RuntimeException("Room not found"));
    }

    private User currentUser() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth.getName() == null) throw new RuntimeException("Not authenticated");
        return userRepo.findByEmail(auth.getName())
                .orElseThrow(() -> new RuntimeException("User not found"));
    }

    private User currentUserOrNull() {
        try {
            return currentUser();
        } catch (Exception e) {
            return null;
        }
    }

    private void requireCreatorOrAdmin(ContestRoom room, User me) {
        if (me.getRole() == Role.ADMIN) return;
        if (!room.getCreator().getId().equals(me.getId())) {
            throw new RuntimeException("Only the room creator can do this");
        }
    }

    private void requireAdmin() {
        if (currentUser().getRole() != Role.ADMIN) {
            throw new RuntimeException("Admin only");
        }
    }

    private static RoomType parseType(String t) {
        if (t == null) return RoomType.PUBLIC;
        try {
            return RoomType.valueOf(t.trim().toUpperCase(Locale.ROOT));
        } catch (Exception e) {
            return RoomType.PUBLIC;
        }
    }

    private static Integer nz(Integer v, int d) {
        return v != null && v > 0 ? v : d;
    }

    private static String blankToNull(String s) {
        if (s == null || s.isBlank()) return null;
        return s.trim();
    }
}
