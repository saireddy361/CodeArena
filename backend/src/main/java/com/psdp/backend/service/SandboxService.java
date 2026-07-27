package com.psdp.backend.service;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.psdp.backend.dto.SandboxProgramRequest;
import com.psdp.backend.dto.SandboxProgramResponse;
import com.psdp.backend.entity.SandboxProgram;
import com.psdp.backend.entity.User;
import com.psdp.backend.repository.SandboxProgramRepository;
import com.psdp.backend.repository.UserRepository;

@Service
public class SandboxService {
    private static final int MAX_PROGRAMS_PER_USER = 50;
    private static final Set<String> ALLOWED_LANGUAGES = Set.of(
            "Java", "Python", "C++", "C", "JavaScript",
            "TypeScript", "C#", "Go", "Ruby", "PHP");

    private final SandboxProgramRepository programRepository;
    private final UserRepository userRepository;

    public SandboxService(
            SandboxProgramRepository programRepository,
            UserRepository userRepository) {
        this.programRepository = programRepository;
        this.userRepository = userRepository;
    }

    public List<SandboxProgramResponse> listMine() {
        User user = currentUser();
        return programRepository.findByUserIdOrderByUpdatedAtDesc(user.getId()).stream()
                .map(this::toResponse)
                .collect(Collectors.toList());
    }

    public SandboxProgramResponse getMine(Long id) {
        return toResponse(requireOwned(id));
    }

    @Transactional
    public SandboxProgramResponse create(SandboxProgramRequest request) {
        User user = currentUser();
        if (programRepository.countByUserId(user.getId()) >= MAX_PROGRAMS_PER_USER) {
            throw new RuntimeException(
                    "Sandbox limit reached (" + MAX_PROGRAMS_PER_USER + " programs). Delete some first.");
        }

        SandboxProgram program = SandboxProgram.builder()
                .title(cleanTitle(request.getTitle()))
                .language(normalizeLanguage(request.getLanguage()))
                .sourceCode(request.getSourceCode())
                .stdin(request.getStdin() == null ? "" : request.getStdin())
                .user(user)
                .build();

        return toResponse(programRepository.save(program));
    }

    @Transactional
    public SandboxProgramResponse update(Long id, SandboxProgramRequest request) {
        SandboxProgram program = requireOwned(id);
        program.setTitle(cleanTitle(request.getTitle()));
        program.setLanguage(normalizeLanguage(request.getLanguage()));
        program.setSourceCode(request.getSourceCode());
        program.setStdin(request.getStdin() == null ? "" : request.getStdin());
        return toResponse(programRepository.save(program));
    }

    @Transactional
    public void delete(Long id) {
        SandboxProgram program = requireOwned(id);
        programRepository.delete(program);
    }

    public ResponseEntity<byte[]> download(Long id) {
        SandboxProgram program = requireOwned(id);
        String filename = safeFilename(program.getTitle(), program.getLanguage());
        byte[] body = program.getSourceCode().getBytes(StandardCharsets.UTF_8);

        return ResponseEntity.ok()
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                .contentType(MediaType.APPLICATION_OCTET_STREAM)
                .contentLength(body.length)
                .body(body);
    }

    private SandboxProgram requireOwned(Long id) {
        User user = currentUser();
        return programRepository.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> new RuntimeException("Sandbox program not found"));
    }

    private User currentUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || authentication.getName() == null) {
            throw new RuntimeException("Not authenticated");
        }
        return userRepository.findByEmail(authentication.getName())
                .orElseThrow(() -> new RuntimeException("User not found"));
    }

    private SandboxProgramResponse toResponse(SandboxProgram p) {
        return SandboxProgramResponse.builder()
                .id(p.getId())
                .title(p.getTitle())
                .language(p.getLanguage())
                .sourceCode(p.getSourceCode())
                .stdin(p.getStdin())
                .createdAt(p.getCreatedAt())
                .updatedAt(p.getUpdatedAt())
                .build();
    }

    private static String cleanTitle(String title) {
        String t = title == null ? "" : title.trim();
        if (t.isEmpty()) {
            return "Untitled";
        }
        return t.length() > 120 ? t.substring(0, 120) : t;
    }

    private static String normalizeLanguage(String language) {
        if (language == null || language.isBlank()) {
            throw new RuntimeException("Language is required");
        }
        String trimmed = language.trim();
        for (String allowed : ALLOWED_LANGUAGES) {
            if (allowed.equalsIgnoreCase(trimmed)) {
                return allowed;
            }
        }
        // Common aliases
        String lower = trimmed.toLowerCase(Locale.ROOT);
        return switch (lower) {
            case "py", "python3" -> "Python";
            case "cpp", "c++", "cplusplus" -> "C++";
            case "js", "node", "nodejs" -> "JavaScript";
            case "ts" -> "TypeScript";
            case "csharp", "cs", "c-sharp", "c#" -> "C#";
            case "golang" -> "Go";
            case "rb" -> "Ruby";
            case "c" -> "C";
            case "java" -> "Java";
            case "go" -> "Go";
            case "ruby" -> "Ruby";
            case "php" -> "PHP";
            case "typescript" -> "TypeScript";
            case "python" -> "Python";
            case "javascript" -> "JavaScript";
            default -> throw new RuntimeException(
                    "Unsupported language. Use Java, Python, C++, C, JavaScript, TypeScript, C#, Go, Ruby, or PHP.");
        };
    }

    private static String safeFilename(String title, String language) {
        String base = title == null ? "program" : title.trim();
        base = base.replaceAll("[^a-zA-Z0-9._\\- ]", "").trim();
        if (base.isEmpty()) {
            base = "program";
        }
        base = base.replace(' ', '_');
        if (base.length() > 60) {
            base = base.substring(0, 60);
        }
        return base + extensionFor(language);
    }

    private static String extensionFor(String language) {
        if (language == null) {
            return ".txt";
        }
        return switch (language) {
            case "Java" -> ".java";
            case "Python" -> ".py";
            case "C++" -> ".cpp";
            case "C" -> ".c";
            case "JavaScript" -> ".js";
            case "TypeScript" -> ".ts";
            case "C#" -> ".cs";
            case "Go" -> ".go";
            case "Ruby" -> ".rb";
            case "PHP" -> ".php";
            default -> ".txt";
        };
    }
}
