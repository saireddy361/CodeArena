package com.psdp.backend.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class HomeController {

    @GetMapping("/")
    public String home() {
        return "Programming Skill Development Platform Backend is Running!";
    }

    @GetMapping("/api/test")
    public String test() {
        return "API Working Successfully";
    }
}
