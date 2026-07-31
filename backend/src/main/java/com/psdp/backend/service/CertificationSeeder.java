package com.psdp.backend.service;

import java.util.ArrayList;
import java.util.List;

import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.psdp.backend.entity.ManagedCertification;
import com.psdp.backend.repository.ManagedCertificationRepository;

@Service
public class CertificationSeeder {

    private final ManagedCertificationRepository repo;

    public CertificationSeeder(ManagedCertificationRepository repo) {
        this.repo = repo;
    }

    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    public void seed() {
        if (repo.count() > 0) return;

        List<ManagedCertification> certs = new ArrayList<>();

        // ========== PROGRAMMING LANGUAGES ==========
        String lang = "LANGUAGE";

        // Java
        certs.add(cert("Certified Java Beginner", "Master Java fundamentals — syntax, data types, control flow, and basic OOP.", lang, "JAVA", "BEGINNER", "☕", 60, 10));
        certs.add(cert("Certified Java Developer", "Demonstrate intermediate Java skills — collections, streams, exception handling, and file I/O.", lang, "JAVA", "INTERMEDIATE", "☕", 70, 30));
        certs.add(cert("Certified Java Professional", "Prove advanced Java expertise — multithreading, JVM internals, design patterns, and performance tuning.", lang, "JAVA", "ADVANCED", "☕", 80, 75));

        // Python
        certs.add(cert("Certified Python Beginner", "Learn Python basics — variables, loops, functions, and data structures.", lang, "PYTHON", "BEGINNER", "🐍", 60, 10));
        certs.add(cert("Certified Python Developer", "Build intermediate Python skills — OOP, file handling, modules, and error handling.", lang, "PYTHON", "INTERMEDIATE", "🐍", 70, 30));
        certs.add(cert("Certified Python Professional", "Master advanced Python — decorators, generators, async, and data processing.", lang, "PYTHON", "ADVANCED", "🐍", 80, 75));

        // C++
        certs.add(cert("Certified C++ Beginner", "Understand C++ basics — syntax, pointers, arrays, and functions.", lang, "CPP", "BEGINNER", "⚡", 60, 10));
        certs.add(cert("Certified C++ Intermediate", "Develop intermediate C++ skills — OOP, STL, file handling, and memory management.", lang, "CPP", "INTERMEDIATE", "⚡", 70, 30));
        certs.add(cert("Certified C++ Professional", "Show advanced C++ expertise — templates, move semantics, multi-threading, and optimization.", lang, "CPP", "ADVANCED", "⚡", 80, 75));

        // JavaScript
        certs.add(cert("JavaScript Fundamentals", "Grasp JavaScript basics — variables, functions, DOM manipulation, and events.", lang, "JAVASCRIPT", "BEGINNER", "🟨", 60, 10));
        certs.add(cert("Modern JavaScript Developer", "Master ES6+ features — promises, async/await, modules, and closures.", lang, "JAVASCRIPT", "INTERMEDIATE", "🟨", 70, 30));
        certs.add(cert("JavaScript Professional", "Demonstrate advanced JS — event loop, prototypes, performance, and testing.", lang, "JAVASCRIPT", "ADVANCED", "🟨", 80, 75));

        // SQL
        certs.add(cert("SQL Beginner", "Write basic SQL queries — SELECT, INSERT, UPDATE, DELETE, and simple joins.", lang, "SQL", "BEGINNER", "🗄️", 60, 5));
        certs.add(cert("SQL Intermediate", "Handle complex queries — subqueries, aggregations, CTEs, and window functions.", lang, "SQL", "INTERMEDIATE", "🗄️", 70, 15));
        certs.add(cert("SQL Professional", "Master advanced SQL — query optimization, indexing, transactions, and database design.", lang, "SQL", "ADVANCED", "🗄️", 80, 30));

        // C
        certs.add(cert("C Programming Basics", "Learn C fundamentals — pointers, memory management, structs, and file I/O.", lang, "C", "BEGINNER", "🔵", 60, 10));
        certs.add(cert("Advanced C Programming", "Master advanced C — dynamic memory, function pointers, preprocessor, and system calls.", lang, "C", "ADVANCED", "🔵", 80, 40));

        // ========== WEB DEVELOPMENT ==========
        String web = "WEB_DEV";

        certs.add(cert("HTML Fundamentals", "Build structured web pages with semantic HTML5 elements.", web, null, "BEGINNER", "🌐", 50, 3));
        certs.add(cert("CSS Fundamentals", "Style web pages with CSS3 — selectors, layouts, flexbox, and grid.", web, null, "BEGINNER", "🎨", 50, 3));
        certs.add(cert("Responsive Web Design", "Create responsive layouts that work on all screen sizes.", web, null, "INTERMEDIATE", "📱", 60, 5));
        certs.add(cert("React Developer", "Build modern UIs with React — components, hooks, state management, and routing.", web, "JAVASCRIPT", "INTERMEDIATE", "⚛️", 70, 15));
        certs.add(cert("Spring Boot Developer", "Develop production-grade REST APIs with Spring Boot.", web, "JAVA", "INTERMEDIATE", "🍃", 70, 15));
        certs.add(cert("REST API Developer", "Design and implement scalable RESTful APIs.", web, null, "INTERMEDIATE", "🔗", 65, 10));

        // ========== DSA ==========
        String dsa = "DSA";

        certs.add(cert("Arrays", "Master array operations — traversal, rotation, sorting, and two-pointer techniques.", dsa, null, "BEGINNER", "📊", 0, 5));
        certs.add(cert("Strings", "Solve string problems — pattern matching, palindromes, anagrams, and manipulation.", dsa, null, "BEGINNER", "📝", 0, 5));
        certs.add(cert("Searching", "Implement linear search, binary search, and variations.", dsa, null, "BEGINNER", "🔍", 0, 5));
        certs.add(cert("Sorting", "Understand bubble, merge, quick, heap sort and their complexities.", dsa, null, "BEGINNER", "📋", 0, 5));
        certs.add(cert("Linked Lists", "Implement singly, doubly, and circular linked lists with common operations.", dsa, null, "INTERMEDIATE", "🔗", 0, 8));
        certs.add(cert("Trees", "Traverse and manipulate binary trees, BSTs, and balanced trees.", dsa, null, "INTERMEDIATE", "🌳", 0, 8));
        certs.add(cert("Stack & Queue", "Implement stacks and queues with array and linked list backends.", dsa, null, "INTERMEDIATE", "📚", 0, 6));
        certs.add(cert("Graphs", "Traverse graphs with BFS/DFS, detect cycles, and find shortest paths.", dsa, null, "ADVANCED", "🕸️", 0, 10));
        certs.add(cert("Dynamic Programming", "Solve optimization problems with memoization and tabulation.", dsa, null, "ADVANCED", "🧩", 0, 10));
        certs.add(cert("DSA Master", "Master all DSA topics and solve 300+ problems across all difficulty levels.", dsa, null, "EXPERT", "🏆", 0, 300));

        // ========== CLOUD ==========
        String cloud = "CLOUD";

        certs.add(cert("AWS Cloud Practitioner", "Understand AWS cloud concepts, core services, and the shared responsibility model.", cloud, null, "BEGINNER", "☁️", 50, 5));
        certs.add(cert("Docker Fundamentals", "Containerize applications with Docker — images, containers, volumes, and networking.", cloud, null, "INTERMEDIATE", "🐳", 60, 5));

        // ========== DATABASE ==========
        String db = "DATABASE";

        certs.add(cert("SQL Basics", "Write SQL queries to create, read, update, and delete data.", db, "SQL", "BEGINNER", "🗄️", 50, 5));
        certs.add(cert("Database Design", "Design normalized database schemas with proper relationships and indexes.", db, null, "INTERMEDIATE", "📐", 60, 5));

        // ========== SOFTWARE ENGINEERING ==========
        String se = "SOFTWARE_ENG";

        certs.add(cert("Git & GitHub", "Version control with Git — branching, merging, pull requests, and collaboration.", se, null, "BEGINNER", "🔀", 0, 3));
        certs.add(cert("OOP Fundamentals", "Understand encapsulation, inheritance, polymorphism, and abstraction.", se, null, "BEGINNER", "🔷", 0, 5));
        certs.add(cert("Clean Code", "Write readable, maintainable code following industry best practices.", se, null, "INTERMEDIATE", "✨", 0, 5));
        certs.add(cert("System Design Fundamentals", "Design scalable systems — load balancers, caching, databases, and microservices.", se, null, "ADVANCED", "🏗️", 0, 5));

        // ========== ADDITIONAL LANGUAGES ==========

        // Go
        certs.add(cert("Go Basics", "Learn Go fundamentals — syntax, goroutines, channels, and interfaces.", lang, "GO", "BEGINNER", "🔵", 60, 10));
        certs.add(cert("Go Developer", "Build concurrent Go applications — advanced goroutines, testing, and profiling.", lang, "GO", "INTERMEDIATE", "🔵", 70, 25));

        // Rust
        certs.add(cert("Rust Fundamentals", "Master Rust basics — ownership, borrowing, lifetimes, and traits.", lang, "RUST", "BEGINNER", "🦀", 60, 10));
        certs.add(cert("Rust Systems Developer", "Write safe systems software with Rust — concurrency, unsafe code, and FFI.", lang, "RUST", "ADVANCED", "🦀", 80, 40));

        // Kotlin
        certs.add(cert("Kotlin Beginner", "Learn Kotlin basics — null safety, collections, and coroutines.", lang, "KOTLIN", "BEGINNER", "🟣", 60, 10));
        certs.add(cert("Kotlin Developer", "Build Android and backend apps with Kotlin — flows, serialization, and Ktor.", lang, "KOTLIN", "INTERMEDIATE", "🟣", 70, 20));

        // ========== ADDITIONAL WEB ==========

        certs.add(cert("TypeScript Developer", "Write type-safe JavaScript with TypeScript — generics, decorators, and advanced types.", web, "JAVASCRIPT", "INTERMEDIATE", "📘", 65, 10));
        certs.add(cert("Node.js Backend Developer", "Build server-side applications with Node.js, Express, and MongoDB.", web, "JAVASCRIPT", "INTERMEDIATE", "🟢", 65, 10));

        // ========== ADDITIONAL CLOUD ==========

        certs.add(cert("Kubernetes Essentials", "Orchestrate containers with Kubernetes — pods, services, deployments, and Helm.", cloud, null, "INTERMEDIATE", "☸️", 60, 5));
        certs.add(cert("CI/CD Pipeline Developer", "Automate build, test, and deployment pipelines with Jenkins and GitHub Actions.", cloud, null, "INTERMEDIATE", "🔄", 60, 5));

        // ========== MILESTONES ==========
        String mile = "MILESTONE";

        certs.add(cert("First Accepted Solution", "Solved your first coding problem on CodeArena.", mile, null, "BRONZE", "🌟", 0, 1));
        certs.add(cert("Solved 5 Problems", "Solved 5 coding problems.", mile, null, "BRONZE", "⭐", 0, 5));
        certs.add(cert("Solved 10 Problems", "Solved 10 coding problems.", mile, null, "BRONZE", "⭐", 0, 10));
        certs.add(cert("Solved 25 Problems", "Solved 25 coding problems.", mile, null, "BRONZE", "🏅", 0, 25));
        certs.add(cert("Solved 50 Problems", "Solved 50 coding problems.", mile, null, "SILVER", "🥈", 0, 50));
        certs.add(cert("Solved 100 Problems", "Solved 100 coding problems.", mile, null, "SILVER", "🥇", 0, 100));
        certs.add(cert("Solved 200 Problems", "Solved 200 coding problems.", mile, null, "GOLD", "🏆", 0, 200));
        certs.add(cert("Solved 250 Problems", "Solved 250 coding problems.", mile, null, "GOLD", "🏆", 0, 250));
        certs.add(cert("Solved 500 Problems", "Solved 500 coding problems.", mile, null, "GOLD", "👑", 0, 500));
        certs.add(cert("Solved 1000 Problems", "Solved 1000 coding problems — legendary achievement.", mile, null, "PLATINUM", "💎", 0, 1000));

        // ========== ACHIEVEMENTS ==========
        String ach = "ACHIEVEMENT";

        certs.add(cert("10 Day Streak", "Solved at least one problem on 10 consecutive days.", ach, null, "BRONZE", "🔥", 0, 0));
        certs.add(cert("30 Day Streak", "Solved at least one problem on 30 consecutive days.", ach, null, "SILVER", "💪", 0, 0));
        certs.add(cert("Contest Participant", "Participated in a coding contest or assessment.", ach, null, "BRONZE", "🎯", 0, 0));
        certs.add(cert("Assessment Champion", "Won an assessment competition.", ach, null, "GOLD", "👑", 0, 0));
        certs.add(cert("Top Performer", "Ranked #1 in an assessment.", ach, null, "GOLD", "🏆", 0, 0));
        certs.add(cert("AI Reviewer Expert", "Explored and used AI-powered code review features.", ach, null, "SILVER", "🤖", 0, 0));
        certs.add(cert("Perfect Score", "Solved a problem with 100% test cases on first attempt.", ach, null, "GOLD", "💯", 0, 0));
        certs.add(cert("Speed Demon", "Solved a problem in under 5 minutes.", ach, null, "SILVER", "⚡", 0, 0));
        certs.add(cert("Early Adopter", "Joined CodeArena during the beta period.", ach, null, "BRONZE", "🕐", 0, 0));

        // ========== SKILL PATHS ==========
        String path = "SKILL_PATH";

        certs.add(pathCert("Java Developer Path", "Complete all milestones — Java Basics → OOP → Collections → Exceptions → Multithreading → JDBC → Spring Boot → REST API.", path, "JAVA", "ADVANCED", "☕"));
        certs.add(pathCert("Python Developer Path", "Complete all milestones — Python Basics → Functions → OOP → File Handling → NumPy → Pandas → Flask.", path, "PYTHON", "ADVANCED", "🐍"));
        certs.add(pathCert("MERN Developer Path", "Complete all milestones — HTML → CSS → JavaScript → React → Node.js → Express → MongoDB.", path, "JAVASCRIPT", "ADVANCED", "⚛️"));
        certs.add(pathCert("DSA Master Path", "Complete all milestones — Arrays → Strings → Linked Lists → Trees → Graphs → Dynamic Programming.", path, null, "EXPERT", "🏆"));

        repo.saveAll(certs);
    }

    private ManagedCertification cert(String name, String description, String category,
                                       String language, String difficulty, String badge,
                                       int passingScore, int requiredProblems) {
        return ManagedCertification.builder()
                .name(name)
                .description(description)
                .category(category)
                .language(language)
                .difficulty(difficulty)
                .badge(badge)
                .certificateTemplate("default")
                .passingScore(passingScore)
                .requiredProblems(requiredProblems)
                .status("ACTIVE")
                .build();
    }

    private ManagedCertification pathCert(String name, String description, String category,
                                           String language, String difficulty, String badge) {
        return ManagedCertification.builder()
                .name(name)
                .description(description)
                .category(category)
                .language(language)
                .difficulty(difficulty)
                .badge(badge)
                .certificateTemplate("skill-path")
                .passingScore(0)
                .requiredProblems(0)
                .status("ACTIVE")
                .build();
    }
}
