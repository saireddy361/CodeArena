package com.psdp.backend.execution;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.psdp.backend.service.JudgeService;

@RestController
@RequestMapping("/api/code")
@CrossOrigin(origins = "*")
public class Judge0Controller {
    @Autowired
    private Judge0Service judge0Service;

    @Autowired
    private JudgeService judgeService;

    @PostMapping("/run")
    public RunCodeResponse run(@RequestBody RunCodeRequest request) {
        return judge0Service.execute(request);
    }

    @PostMapping("/run-samples")
    public RunSamplesResponse runSamples(@RequestBody RunSamplesRequest request) {
        return judgeService.runSampleTests(
                request.getProblemId(),
                request.getLanguage(),
                request.getSourceCode());
    }
}
