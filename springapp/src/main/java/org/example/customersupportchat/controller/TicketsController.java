package org.example.customersupportchat.controller;

import org.example.customersupportchat.entity.ResponsesEntity;
import org.example.customersupportchat.entity.TicketsEntity;
import org.example.customersupportchat.service.TicketsService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/tickets")
@CrossOrigin(origins = "http://localhost:3000")
public class TicketsController {
    @Autowired
    TicketsService service;

    @GetMapping("/fetchTicketsdetails")
    public ResponseEntity<List<TicketsEntity>> getAllTickets(Authentication auth) {
        String userEmail = auth.getName();
        List<TicketsEntity> tickets = service.getAllTickets(userEmail);
        return ResponseEntity.ok(tickets);
    }

    @PutMapping("/updateTicketAssign/{id}/unassign")
    public ResponseEntity<TicketsEntity> unassignTicket(@PathVariable Long id, Authentication auth) {
        String userEmail = auth.getName();
        TicketsEntity ticket = service.unassignTicket(id, userEmail);
        return ResponseEntity.ok(ticket);
    }

    @GetMapping("/my")
    public ResponseEntity<List<TicketsEntity>> getMyTickets(Authentication auth) {
        String userEmail = auth.getName();
        List<TicketsEntity> tickets = service.getMyTickets(userEmail);
        return ResponseEntity.ok(tickets);
    }

    @GetMapping("/{id}")
    public ResponseEntity<TicketsEntity> getTicketById(@PathVariable Long id, Authentication auth) {
        String userEmail = auth.getName();
        TicketsEntity ticket = service.getTicketById(id, userEmail);
        return ResponseEntity.ok(ticket);
    }

    @PostMapping
    public ResponseEntity<TicketsEntity> createTicket(@RequestBody Map<String, Object> ticketData, Authentication auth) {
        String userEmail = auth.getName();
        TicketsEntity ticket = service.createTicket(ticketData, userEmail);
        return ResponseEntity.ok(ticket);
    }

    @PutMapping("/{id}")
    public ResponseEntity<TicketsEntity> updateTicket(@PathVariable Long id, @RequestBody Map<String, Object> updates, Authentication auth) {
        String userEmail = auth.getName();
        TicketsEntity ticket = service.updateTicket(id, updates, userEmail);
        return ResponseEntity.ok(ticket);
    }

    @PutMapping("/{id}/assign")
    public ResponseEntity<TicketsEntity> assignTicket(@PathVariable Long id, @RequestBody Map<String, Object> assignData, Authentication auth) {
        String userEmail = auth.getName();
        TicketsEntity ticket = service.assignTicket(id, assignData, userEmail);
        return ResponseEntity.ok(ticket);
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<TicketsEntity> updateTicketStatus(@PathVariable Long id, @RequestBody Map<String, String> statusData, Authentication auth) {
        String userEmail = auth.getName();
        String status = statusData.get("status");
        String comment = statusData.get("comment");
        TicketsEntity ticket = service.updateTicketStatus(id, status, comment, userEmail);
        return ResponseEntity.ok(ticket);
    }


    @DeleteMapping("/{id}")
    public ResponseEntity<String> deleteTicket(@PathVariable Long id, Authentication auth) {
        String userEmail = auth.getName();
        service.deleteTicket(id, userEmail);
        return ResponseEntity.ok("Ticket deleted successfully");
    }

    @PostMapping("/{id}/responses")
    public ResponseEntity<?> addResponse(@PathVariable Long id, @RequestBody Map<String, String> responseData, Authentication auth) {
        try {
            String userEmail = auth.getName();
            String responseText = responseData.get("responseText");
            
            System.out.println("Adding response for ticket ID: " + id);
            System.out.println("User email: " + userEmail);
            System.out.println("Response text: " + responseText);
            
            if (responseText == null || responseText.trim().isEmpty()) {
                return ResponseEntity.badRequest().body("Response text cannot be empty");
            }
            
            ResponsesEntity response = service.addResponse(id, responseText, userEmail);
            System.out.println("Response saved successfully with ID: " + response.getId());
            return ResponseEntity.ok(response);
        } catch (RuntimeException e) {
            System.err.println("Runtime error: " + e.getMessage());
            e.printStackTrace();
            return ResponseEntity.status(400).body(e.getMessage());
        } catch (Exception e) {
            System.err.println("Unexpected error: " + e.getMessage());
            e.printStackTrace();
            return ResponseEntity.status(500).body("Internal server error: " + e.getMessage());
        }
    }
}
