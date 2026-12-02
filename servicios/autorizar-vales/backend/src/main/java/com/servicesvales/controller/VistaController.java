package com.servicesvales.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class VistaController {
    @GetMapping("/")
    public String inicio() {
        return "redirect:/app/index.html";
    }

    @GetMapping("/app/login")
    public String acceso() {
        return "forward:/app/index.html";
    }

}
