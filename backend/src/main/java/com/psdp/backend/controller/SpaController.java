package com.psdp.backend.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.RequestMapping;

@Controller
public class SpaController {

    @RequestMapping(value = {"/", "/login", "/register", "/forgot-password", "/profile", "/problems/**", "/submissions/**", "/manage-problems/**", "/manage-submissions/**", "/manage-users/**", "/certificate/**", "/sandbox", "/assessments/**", "/assessment/**", "/admin/**"})
    public String forward() {
        return "forward:/index.html";
    }
}
