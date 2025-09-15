package org.example.customersupportchat.service;

import org.example.customersupportchat.entity.*;
import org.example.customersupportchat.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Service
public class TicketsService {
    @Autowired
    TicketsRepository ticketsRepository;
    
    @Autowired
    UsersRepository usersRepository;
    
    @Autowired
    CategoryRepository categoryRepository;
    
    @Autowired
    PriorityRepository priorityRepository;
    
    @Autowired
    ResponsesRepository responsesRepository;

    public List<TicketsEntity> getAllTickets(String userEmail) {
        UsersEntity user = usersRepository.findByEmail(userEmail)
            .orElseThrow(() -> new RuntimeException("User not found"));
        
        if (user.getRole() == UsersEntity.Role.CUSTOMER) {
            return ticketsRepository.findByCustomerEmail(userEmail);
        }
        return ticketsRepository.findAll();
    }

    public List<TicketsEntity> getMyTickets(String userEmail) {
        return ticketsRepository.findByCustomerEmail(userEmail);
    }

    public TicketsEntity getTicketById(Long id, String userEmail) {
        UsersEntity user = usersRepository.findByEmail(userEmail)
            .orElseThrow(() -> new RuntimeException("User not found"));
        
        TicketsEntity ticket = ticketsRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Ticket not found"));
        
        if (user.getRole() == UsersEntity.Role.CUSTOMER && !ticket.getCustomer().getEmail().equals(userEmail)) {
            throw new RuntimeException("Access denied");
        }

        List<ResponsesEntity> responses = responsesRepository.findByTicketOrderByCreatedAtAsc(ticket);
        ticket.setResponses(responses);
        
        return ticket;
    }

    public TicketsEntity createTicket(Map<String, Object> ticketData, String userEmail) {
        UsersEntity customer = usersRepository.findByEmail(userEmail)
            .orElseThrow(() -> new RuntimeException("User not found"));
        
        if (customer.getRole() != UsersEntity.Role.CUSTOMER) {
            throw new RuntimeException("Only customers can create tickets");
        }
        
        TicketsEntity ticket = new TicketsEntity();
        ticket.setTitle((String) ticketData.get("title"));
        ticket.setDescription((String) ticketData.get("description"));
        ticket.setCustomer(customer);
        ticket.setStatus(TicketsEntity.Status.New);
        
        if (ticketData.get("categoryId") != null) {
            Long categoryId = Long.valueOf(ticketData.get("categoryId").toString());
            CategoryEntity category = categoryRepository.findById(categoryId).orElse(null);
            ticket.setCategory(category);
        }
        
        if (ticketData.get("priorityId") != null) {
            Long priorityId = Long.valueOf(ticketData.get("priorityId").toString());
            PriorityEntity priority = priorityRepository.findById(priorityId).orElse(null);
            ticket.setPriority(priority);
        }
        
        return ticketsRepository.save(ticket);
    }

    public TicketsEntity updateTicket(Long id, Map<String, Object> updates, String userEmail) {
        UsersEntity user = usersRepository.findByEmail(userEmail)
            .orElseThrow(() -> new RuntimeException("User not found"));
        
        TicketsEntity ticket = ticketsRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Ticket not found"));
        
        if (user.getRole() == UsersEntity.Role.CUSTOMER) {
            throw new RuntimeException("Customers cannot update tickets directly");
        }
        
        if (updates.containsKey("title")) {
            ticket.setTitle((String) updates.get("title"));
        }
        if (updates.containsKey("description")) {
            ticket.setDescription((String) updates.get("description"));
        }
        if (updates.containsKey("status")) {
            String statusStr = (String) updates.get("status");
            TicketsEntity.Status ticketStatus;
            switch (statusStr) {
                case "In Progress":
                    ticketStatus = TicketsEntity.Status.InProgress;
                    break;
                case "New":
                    ticketStatus = TicketsEntity.Status.New;
                    break;
                case "Resolved":
                    ticketStatus = TicketsEntity.Status.Resolved;
                    break;
                case "Closed":
                    ticketStatus = TicketsEntity.Status.Closed;
                    break;
                default:
                    throw new RuntimeException("Invalid status: " + statusStr);
            }
            ticket.setStatus(ticketStatus);
        }
        
        return ticketsRepository.save(ticket);
    }

    public TicketsEntity assignTicket(Long id, Map<String, Object> assignData, String userEmail) {
        UsersEntity user = usersRepository.findByEmail(userEmail)
            .orElseThrow(() -> new RuntimeException("User not found"));
        
        if (user.getRole() == UsersEntity.Role.CUSTOMER) {
            throw new RuntimeException("Customers cannot assign tickets");
        }
        
        TicketsEntity ticket = ticketsRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Ticket not found"));
        
        if (assignData.get("assignedAgentId") != null) {
            Long agentId = Long.valueOf(assignData.get("assignedAgentId").toString());
            UsersEntity agent = usersRepository.findById(agentId)
                .orElseThrow(() -> new RuntimeException("Agent not found"));
            ticket.setAssignedAgent(agent);
        } else {
            ticket.setAssignedAgent(user);
        }
        
        ticket.setStatus(TicketsEntity.Status.InProgress);
        return ticketsRepository.save(ticket);
    }

    @Transactional
    public TicketsEntity unassignTicket(Long id, String userEmail) {
        UsersEntity user = usersRepository.findByEmail(userEmail)
            .orElseThrow(() -> new RuntimeException("User not found"));

        if (user.getRole() == UsersEntity.Role.CUSTOMER) {
            throw new RuntimeException("Customers cannot unassign tickets");
        }
        
        TicketsEntity ticket = ticketsRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Ticket not found"));

        responsesRepository.deleteByTicket(ticket);

        ticket.setAssignedAgent(null);
        ticket.setStatus(TicketsEntity.Status.New);
        
        return ticketsRepository.save(ticket);
    }

    public TicketsEntity updateTicketStatus(Long id, String status, String comment, String userEmail) {
        UsersEntity user = usersRepository.findByEmail(userEmail)
            .orElseThrow(() -> new RuntimeException("User not found"));
        
        TicketsEntity ticket = ticketsRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Ticket not found"));
        
        if (user.getRole() == UsersEntity.Role.CUSTOMER && !status.equals("In Progress")) {
            throw new RuntimeException("Customers can only reopen tickets");
        }
        
        TicketsEntity.Status ticketStatus;
        switch (status) {
            case "In Progress":
                ticketStatus = TicketsEntity.Status.InProgress;
                break;
            case "New":
                ticketStatus = TicketsEntity.Status.New;
                break;
            case "Resolved":
                ticketStatus = TicketsEntity.Status.Resolved;
                break;
            case "Closed":
                ticketStatus = TicketsEntity.Status.Closed;
                break;
            default:
                throw new RuntimeException("Invalid status: " + status);
        }
        
        ticket.setStatus(ticketStatus);
        
        if (comment != null && !comment.trim().isEmpty()) {
            ResponsesEntity response = new ResponsesEntity();
            response.setTicket(ticket);
            response.setUser(user);
            response.setResponseText(comment);
            response.setCreatedAt(LocalDateTime.now());
            responsesRepository.save(response);
        }
        
        return ticketsRepository.save(ticket);
    }

    public void deleteTicket(Long id, String userEmail) {
        UsersEntity user = usersRepository.findByEmail(userEmail)
            .orElseThrow(() -> new RuntimeException("User not found"));
        
        if (user.getRole() != UsersEntity.Role.ADMIN) {
            throw new RuntimeException("Only admins can delete tickets");
        }
        
        if (!ticketsRepository.existsById(id)) {
            throw new RuntimeException("Ticket not found");
        }
        
        ticketsRepository.deleteById(id);
    }



    public ResponsesEntity addResponse(Long ticketId, String responseText, String userEmail) {
        UsersEntity user = usersRepository.findByEmail(userEmail)
            .orElseThrow(() -> new RuntimeException("User not found"));
        
        TicketsEntity ticket = ticketsRepository.findById(ticketId)
            .orElseThrow(() -> new RuntimeException("Ticket not found"));

        if (user.getRole() == UsersEntity.Role.CUSTOMER && !ticket.getCustomer().getEmail().equals(userEmail)) {
            throw new RuntimeException("Access denied");
        }
        
        ResponsesEntity response = new ResponsesEntity();
        response.setTicket(ticket);
        response.setUser(user);
        response.setResponseText(responseText);
        response.setCreatedAt(LocalDateTime.now());
        
        ResponsesEntity savedResponse = responsesRepository.save(response);

        if (user.getRole() == UsersEntity.Role.CUSTOMER && ticket.getStatus() == TicketsEntity.Status.Resolved) {
            ticket.setStatus(TicketsEntity.Status.InProgress);
            ticketsRepository.save(ticket);
        }
        
        return savedResponse;
    }

    public Map<String, Object> getStatusBreakdown() {
        List<TicketsEntity> allTickets = ticketsRepository.findAll();
        Map<String, Long> statusCounts = new java.util.HashMap<>();
        
        for (TicketsEntity.Status status : TicketsEntity.Status.values()) {
            long count = allTickets.stream()
                .filter(ticket -> ticket.getStatus() == status)
                .count();
            statusCounts.put(status.name(), count);
        }
        
        Map<String, Object> result = new java.util.HashMap<>();
        result.put("statusBreakdown", statusCounts);
        result.put("totalTickets", allTickets.size());
        return result;
    }

    public Map<String, Object> getResolutionTimeReport() {
        List<TicketsEntity> resolvedTickets = ticketsRepository.findByStatus(TicketsEntity.Status.Resolved);
        
        double avgResolutionTime = resolvedTickets.stream()
            .mapToLong(ticket -> java.time.Duration.between(ticket.getCreatedAt(), LocalDateTime.now()).toHours())
            .average()
            .orElse(0.0);
        
        Map<String, Object> result = new java.util.HashMap<>();
        result.put("averageResolutionTimeHours", avgResolutionTime);
        result.put("resolvedTicketsCount", resolvedTickets.size());
        return result;
    }

    public Map<String, Object> getAgentPerformance() {
        List<UsersEntity> agents = usersRepository.findByRole(UsersEntity.Role.AGENT);
        Map<String, Object> performance = new java.util.HashMap<>();
        
        for (UsersEntity agent : agents) {
            List<TicketsEntity> assignedTickets = ticketsRepository.findByAssignedAgent(agent);
            long resolvedCount = assignedTickets.stream()
                .filter(ticket -> ticket.getStatus() == TicketsEntity.Status.Resolved)
                .count();
            
            Map<String, Object> agentStats = new java.util.HashMap<>();
            agentStats.put("totalAssigned", assignedTickets.size());
            agentStats.put("resolved", resolvedCount);
            agentStats.put("resolutionRate", assignedTickets.size() > 0 ? (double) resolvedCount / assignedTickets.size() * 100 : 0);
            
            performance.put(agent.getName(), agentStats);
        }
        
        return performance;
    }
}
