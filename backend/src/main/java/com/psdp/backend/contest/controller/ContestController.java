package com.psdp.backend.contest.controller;

import java.util.List;

import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.psdp.backend.contest.dto.ContestDtos.AddProblemsRequest;
import com.psdp.backend.contest.dto.ContestDtos.ContestSubmitRequest;
import com.psdp.backend.contest.dto.ContestDtos.ContestSubmitResponse;
import com.psdp.backend.contest.dto.ContestDtos.CreateRoomRequest;
import com.psdp.backend.contest.dto.ContestDtos.InviteRequest;
import com.psdp.backend.contest.dto.ContestDtos.InviteResponse;
import com.psdp.backend.contest.dto.ContestDtos.JoinRoomRequest;
import com.psdp.backend.contest.dto.ContestDtos.LeaderboardEntry;
import com.psdp.backend.contest.dto.ContestDtos.RoomDetail;
import com.psdp.backend.contest.dto.ContestDtos.RoomSummary;
import com.psdp.backend.contest.dto.ContestDtos.UpdateRoomRequest;
import com.psdp.backend.contest.dto.ContestDtos.ViolationRequest;
import com.psdp.backend.contest.dto.ContestDtos.ViolationResponse;
import com.psdp.backend.contest.service.ContestService;
import com.psdp.backend.dto.ApiResponse;
import com.psdp.backend.dto.ProblemRequest;

@RestController
@RequestMapping("/api/rooms")
public class ContestController {
    private final ContestService contestService;

    public ContestController(ContestService contestService) {
        this.contestService = contestService;
    }

    @GetMapping
    public ApiResponse<List<RoomSummary>> list() {
        return new ApiResponse<>(true, "Rooms", contestService.listBrowse());
    }

    @GetMapping("/mine")
    public ApiResponse<List<RoomSummary>> mine() {
        return new ApiResponse<>(true, "My rooms", contestService.listMine());
    }

    @GetMapping("/admin/all")
    public ApiResponse<List<RoomSummary>> adminAll() {
        return new ApiResponse<>(true, "All rooms", contestService.listAllAdmin());
    }

    @GetMapping("/{id}")
    public ApiResponse<RoomDetail> get(@PathVariable Long id) {
        return new ApiResponse<>(true, "Room", contestService.getRoom(id));
    }

    @GetMapping("/code/{code}")
    public ApiResponse<RoomDetail> byCode(@PathVariable String code) {
        return new ApiResponse<>(true, "Room", contestService.getByCode(code));
    }

    @PostMapping
    public ApiResponse<RoomSummary> create(@RequestBody CreateRoomRequest req) {
        return new ApiResponse<>(true, "Room created", contestService.createRoom(req));
    }

    @PutMapping("/{id}")
    public ApiResponse<RoomSummary> update(@PathVariable Long id, @RequestBody UpdateRoomRequest req) {
        return new ApiResponse<>(true, "Room updated", contestService.updateRoom(id, req));
    }

    @DeleteMapping("/{id}")
    public ApiResponse<Void> delete(@PathVariable Long id) {
        contestService.deleteRoom(id);
        return new ApiResponse<>(true, "Room deleted", null);
    }

    @PostMapping("/join")
    public ApiResponse<RoomDetail> join(@RequestBody JoinRoomRequest req) {
        return new ApiResponse<>(true, "Joined", contestService.join(req));
    }

    @PostMapping("/{id}/start")
    public ApiResponse<RoomDetail> start(@PathVariable Long id) {
        return new ApiResponse<>(true, "Contest started", contestService.start(id));
    }

    @PostMapping("/{id}/end")
    public ApiResponse<RoomDetail> end(@PathVariable Long id) {
        return new ApiResponse<>(true, "Contest ended", contestService.end(id));
    }

    /**
     * Host/admin: email beautiful HTML invites (room code + secret join code + schedule)
     * to registered participants and/or an explicit email list.
     */
    @PostMapping("/{id}/invite")
    public ApiResponse<InviteResponse> invite(
            @PathVariable Long id, @RequestBody(required = false) InviteRequest req) {
        return new ApiResponse<>(true, "Invites sent", contestService.invite(id, req));
    }

    /** Host/admin: regenerate a unique secret join code. */
    @PostMapping("/{id}/regenerate-secret")
    public ApiResponse<RoomSummary> regenerateSecret(@PathVariable Long id) {
        return new ApiResponse<>(true, "Secret code regenerated", contestService.regenerateSecret(id));
    }

    @PostMapping("/{id}/problems")
    public ApiResponse<RoomDetail> addProblems(
            @PathVariable Long id, @RequestBody AddProblemsRequest req) {
        return new ApiResponse<>(true, "Problems added", contestService.addProblems(id, req));
    }

    /**
     * Create a full custom problem (same payload as admin create) and attach it to the room.
     */
    @PostMapping("/{id}/problems/custom")
    public ApiResponse<RoomDetail> addCustom(
            @PathVariable Long id, @RequestBody ProblemRequest req) {
        return new ApiResponse<>(true, "Custom problem added", contestService.addCustomProblem(id, req));
    }

    @DeleteMapping("/{id}/problems/{problemId}")
    public ApiResponse<Void> removeProblem(@PathVariable Long id, @PathVariable Long problemId) {
        contestService.removeProblem(id, problemId);
        return new ApiResponse<>(true, "Problem removed", null);
    }

    @PostMapping("/{id}/submit")
    public ApiResponse<ContestSubmitResponse> submit(
            @PathVariable Long id, @RequestBody ContestSubmitRequest req) {
        return new ApiResponse<>(true, "Submitted", contestService.submit(id, req));
    }

    @GetMapping("/{id}/leaderboard")
    public ApiResponse<List<LeaderboardEntry>> leaderboard(@PathVariable Long id) {
        return new ApiResponse<>(true, "Leaderboard", contestService.leaderboard(id));
    }

    @GetMapping("/{id}/winners")
    public ApiResponse<List<LeaderboardEntry>> winners(@PathVariable Long id) {
        return new ApiResponse<>(true, "Winners", contestService.winners(id));
    }

    @PostMapping("/{id}/violations")
    public ApiResponse<ViolationResponse> violation(
            @PathVariable Long id, @RequestBody ViolationRequest req) {
        return new ApiResponse<>(true, "Logged", contestService.reportViolation(id, req));
    }

    @PostMapping("/{id}/finish")
    public ApiResponse<Void> finish(@PathVariable Long id) {
        contestService.finishSelf(id, "LEFT");
        return new ApiResponse<>(true, "Finished", null);
    }
}
