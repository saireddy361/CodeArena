package com.psdp.backend.controller;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.psdp.backend.entity.TestCase;
import com.psdp.backend.service.TestCaseService;

@RestController
@RequestMapping("/api/testcases")
public class TestCaseController {
    @Autowired
    private TestCaseService testCaseService;

    @PostMapping
    public TestCase addTestCase(@RequestBody TestCase testCase) {
        return testCaseService.save(testCase);
    }

    @GetMapping
    public List<TestCase> getAllTestCases() {
        return testCaseService.getAll();
    }

    @GetMapping("/problem/{problemId}")
    public List<TestCase> getTestCasesByProblem(@PathVariable Long problemId) {
        return testCaseService.getByProblem(problemId);
    }
}
