package org.example.customersupportchat.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.example.customersupportchat.service.TicketsService;

import java.util.Map;

@RestController
@RequestMapping("/api/reports")
public class ReportsController {

    @Autowired
    private TicketsService ticketsService;

    @GetMapping("/status-breakdown")
    public ResponseEntity<Map<String, Object>> getStatusBreakdown() {
        Map<String, Object> breakdown = ticketsService.getStatusBreakdown();
        return ResponseEntity.ok(breakdown);
    }

    @GetMapping("/resolution-time")
    public ResponseEntity<Map<String, Object>> getResolutionTimeReport() {
        Map<String, Object> report = ticketsService.getResolutionTimeReport();
        return ResponseEntity.ok(report);
    }

    @GetMapping("/agent-performance")
    public ResponseEntity<Map<String, Object>> getAgentPerformance() {
        Map<String, Object> performance = ticketsService.getAgentPerformance();
        return ResponseEntity.ok(performance);
    }
}