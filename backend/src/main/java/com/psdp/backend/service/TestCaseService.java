package com.psdp.backend.service;

import java.util.List;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.psdp.backend.entity.TestCase;
import com.psdp.backend.repository.TestCaseRepository;

@Service
public class TestCaseService {
    @Autowired
    private TestCaseRepository repository;

    public TestCase save(TestCase testCase) {
        return repository.save(testCase);
    }

    public List<TestCase> getByProblem(Long problemId) {
        return repository.findByProblemId(problemId);
    }

    public List<TestCase> getAll() {
        return repository.findAll();
    }
}
