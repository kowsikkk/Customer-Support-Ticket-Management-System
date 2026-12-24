package org.example.customersupportchat.service;

import org.example.customersupportchat.entity.*;
import org.example.customersupportchat.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.NoSuchElementException;
import java.util.stream.Collectors;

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

    @Autowired
    AttachmentsRepository attachmentsRepository;

    private UsersEntity getUserByEmail(String userEmail) {
        return usersRepository.findByEmail(userEmail)
                .orElseThrow(() -> new NoSuchElementException("User not found"));
    }

    private TicketsEntity getTicketOrThrow(Long id) {
        return ticketsRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Ticket not found"));
    }

    private boolean isAssignedTo(TicketsEntity ticket, UsersEntity user) {
        return ticket.getAssignedAgent() != null && ticket.getAssignedAgent().getId().equals(user.getId());
    }

    private void applyResolvedTimestamp(TicketsEntity ticket, TicketsEntity.Status newStatus) {
        if (newStatus == TicketsEntity.Status.Resolved) {
            ticket.setResolvedAt(LocalDateTime.now());
        } else if (newStatus == TicketsEntity.Status.Closed) {
            if (ticket.getResolvedAt() == null) {
                ticket.setResolvedAt(LocalDateTime.now());
            }
        } else {
            ticket.setResolvedAt(null);
        }
    }

    public List<TicketsEntity> getAllTickets(String userEmail) {
        UsersEntity user = getUserByEmail(userEmail);

        if (user.getRole() == UsersEntity.Role.CUSTOMER) {
            return ticketsRepository.findByCustomerEmail(userEmail);
        }
        if (user.getRole() == UsersEntity.Role.AGENT) {
            return ticketsRepository.findAll().stream()
                    .filter(ticket -> ticket.getAssignedAgent() == null || isAssignedTo(ticket, user))
                    .collect(Collectors.toList());
        }
        return ticketsRepository.findAll();
    }

    public List<TicketsEntity> getMyTickets(String userEmail) {
        return ticketsRepository.findByCustomerEmail(userEmail);
    }

    public TicketsEntity getTicketById(Long id, String userEmail) {
        UsersEntity user = getUserByEmail(userEmail);
        TicketsEntity ticket = getTicketOrThrow(id);

        if (user.getRole() == UsersEntity.Role.CUSTOMER && !ticket.getCustomer().getId().equals(user.getId())) {
            throw new AccessDeniedException("Access denied");
        }
        if (user.getRole() == UsersEntity.Role.AGENT
                && ticket.getAssignedAgent() != null && !isAssignedTo(ticket, user)) {
            throw new AccessDeniedException("Access denied: ticket is assigned to another agent");
        }

        List<ResponsesEntity> responses = responsesRepository.findByTicketOrderByCreatedAtAsc(ticket);
        ticket.setResponses(responses);

        return ticket;
    }

    public TicketsEntity createTicket(Map<String, Object> ticketData, String userEmail) {
        UsersEntity customer = getUserByEmail(userEmail);

        if (customer.getRole() != UsersEntity.Role.CUSTOMER) {
            throw new AccessDeniedException("Only customers can create tickets");
        }

        String title = ticketData.get("title") instanceof String s ? s.trim() : "";
        String description = ticketData.get("description") instanceof String s ? s.trim() : "";
        if (title.isEmpty() || description.isEmpty()) {
            throw new IllegalArgumentException("Title and description are required");
        }

        TicketsEntity ticket = new TicketsEntity();
        ticket.setTitle(title);
        ticket.setDescription(description);
        ticket.setCustomer(customer);
        ticket.setStatus(TicketsEntity.Status.New);

        if (ticketData.get("categoryId") != null && !ticketData.get("categoryId").toString().isBlank()) {
            Long categoryId = Long.valueOf(ticketData.get("categoryId").toString());
            CategoryEntity category = categoryRepository.findById(categoryId)
                    .orElseThrow(() -> new IllegalArgumentException("Invalid category ID"));
            ticket.setCategory(category);
        }

        if (ticketData.get("priorityId") != null && !ticketData.get("priorityId").toString().isBlank()) {
            Long priorityId = Long.valueOf(ticketData.get("priorityId").toString());
            PriorityEntity priority = priorityRepository.findById(priorityId)
                    .orElseThrow(() -> new IllegalArgumentException("Invalid priority ID"));
            ticket.setPriority(priority);
        }

        return ticketsRepository.save(ticket);
    }

    public TicketsEntity updateTicket(Long id, Map<String, Object> updates, String userEmail) {
        UsersEntity user = getUserByEmail(userEmail);
        TicketsEntity ticket = getTicketOrThrow(id);

        if (user.getRole() == UsersEntity.Role.CUSTOMER) {
            throw new AccessDeniedException("Customers cannot update tickets directly");
        }
        if (user.getRole() == UsersEntity.Role.AGENT && !isAssignedTo(ticket, user)) {
            throw new AccessDeniedException("Agents can only update tickets assigned to them");
        }

        if (updates.containsKey("title")) {
            String title = updates.get("title") instanceof String s ? s.trim() : "";
            if (title.isEmpty()) {
                throw new IllegalArgumentException("Title cannot be empty");
            }
            ticket.setTitle(title);
        }
        if (updates.containsKey("description")) {
            String description = updates.get("description") instanceof String s ? s.trim() : "";
            if (description.isEmpty()) {
                throw new IllegalArgumentException("Description cannot be empty");
            }
            ticket.setDescription(description);
        }
        if (updates.containsKey("status")) {
            TicketsEntity.Status newStatus = TicketsEntity.Status.fromString((String) updates.get("status"));
            if (user.getRole() == UsersEntity.Role.AGENT && newStatus == TicketsEntity.Status.Closed) {
                throw new AccessDeniedException("Only admins can close tickets");
            }
            applyResolvedTimestamp(ticket, newStatus);
            ticket.setStatus(newStatus);
        }

        return ticketsRepository.save(ticket);
    }

    public TicketsEntity assignTicket(Long id, Map<String, Object> assignData, String userEmail) {
        UsersEntity user = getUserByEmail(userEmail);

        if (user.getRole() == UsersEntity.Role.CUSTOMER) {
            throw new AccessDeniedException("Customers cannot assign tickets");
        }

        TicketsEntity ticket = getTicketOrThrow(id);

        UsersEntity targetAgent;
        if (assignData != null && assignData.get("assignedAgentId") != null
                && !assignData.get("assignedAgentId").toString().isBlank()) {
            Long agentId = Long.valueOf(assignData.get("assignedAgentId").toString());
            targetAgent = usersRepository.findById(agentId)
                    .orElseThrow(() -> new NoSuchElementException("Agent not found"));
            if (targetAgent.getRole() != UsersEntity.Role.AGENT && targetAgent.getRole() != UsersEntity.Role.ADMIN) {
                throw new IllegalArgumentException("Tickets can only be assigned to AGENT or ADMIN accounts");
            }
        } else {
            targetAgent = user;
        }

        if (user.getRole() == UsersEntity.Role.AGENT) {
            if (ticket.getAssignedAgent() != null && !isAssignedTo(ticket, user)) {
                throw new AccessDeniedException("Agents cannot reassign tickets assigned to another agent");
            }
            if (!targetAgent.getId().equals(user.getId())) {
                throw new AccessDeniedException("Agents can only assign unassigned tickets to themselves");
            }
        }

        ticket.setAssignedAgent(targetAgent);
        if (ticket.getStatus() == TicketsEntity.Status.New || ticket.getStatus() == TicketsEntity.Status.Resolved) {
            ticket.setStatus(TicketsEntity.Status.InProgress);
            ticket.setResolvedAt(null);
        }
        return ticketsRepository.save(ticket);
    }

    @Transactional
    public TicketsEntity unassignTicket(Long id, String userEmail) {
        UsersEntity user = getUserByEmail(userEmail);

        if (user.getRole() == UsersEntity.Role.CUSTOMER) {
            throw new AccessDeniedException("Customers cannot unassign tickets");
        }

        TicketsEntity ticket = getTicketOrThrow(id);

        if (user.getRole() == UsersEntity.Role.AGENT && !isAssignedTo(ticket, user)) {
            throw new AccessDeniedException("Agents can only unassign tickets assigned to themselves");
        }

        ticket.setAssignedAgent(null);
        ticket.setStatus(TicketsEntity.Status.New);
        ticket.setResolvedAt(null);

        return ticketsRepository.save(ticket);
    }

    @Transactional
    public TicketsEntity updateTicketStatus(Long id, String status, String comment, String userEmail) {
        UsersEntity user = getUserByEmail(userEmail);
        TicketsEntity ticket = getTicketOrThrow(id);
        TicketsEntity.Status ticketStatus = TicketsEntity.Status.fromString(status);

        if (user.getRole() == UsersEntity.Role.CUSTOMER) {
            if (!ticket.getCustomer().getId().equals(user.getId())) {
                throw new AccessDeniedException("Access denied");
            }
            if (ticket.getStatus() != TicketsEntity.Status.Resolved
                    || ticketStatus != TicketsEntity.Status.InProgress) {
                throw new AccessDeniedException("Customers can only reopen their own resolved tickets");
            }
        } else if (user.getRole() == UsersEntity.Role.AGENT) {
            if (ticket.getAssignedAgent() != null && !isAssignedTo(ticket, user)) {
                throw new AccessDeniedException("Agents cannot update status of tickets assigned to another agent");
            }
            if (ticket.getAssignedAgent() == null) {
                throw new AccessDeniedException("Please assign the ticket to yourself before updating its status");
            }
            if (ticketStatus == TicketsEntity.Status.Closed) {
                throw new AccessDeniedException("Only admins can close tickets");
            }
        }

        applyResolvedTimestamp(ticket, ticketStatus);
        ticket.setStatus(ticketStatus);

        if (comment != null && !comment.trim().isEmpty()) {
            ResponsesEntity response = new ResponsesEntity();
            response.setTicket(ticket);
            response.setUser(user);
            response.setResponseText(comment.trim());
            response.setCreatedAt(LocalDateTime.now());
            responsesRepository.save(response);
        }

        return ticketsRepository.save(ticket);
    }

    @Transactional
    public void deleteTicket(Long id, String userEmail) {
        UsersEntity user = getUserByEmail(userEmail);

        if (user.getRole() != UsersEntity.Role.ADMIN) {
            throw new AccessDeniedException("Only admins can delete tickets");
        }

        TicketsEntity ticket = getTicketOrThrow(id);
        responsesRepository.deleteByTicket(ticket);
        attachmentsRepository.deleteByTicket(ticket);
        ticketsRepository.delete(ticket);
    }

    @Transactional
    public ResponsesEntity addResponse(Long ticketId, String responseText, String userEmail) {
        if (responseText == null || responseText.trim().isEmpty()) {
            throw new IllegalArgumentException("Response text cannot be empty");
        }

        UsersEntity user = getUserByEmail(userEmail);
        TicketsEntity ticket = getTicketOrThrow(ticketId);

        if (user.getRole() == UsersEntity.Role.CUSTOMER && !ticket.getCustomer().getId().equals(user.getId())) {
            throw new AccessDeniedException("Access denied");
        }
        if (user.getRole() == UsersEntity.Role.AGENT
                && ticket.getAssignedAgent() != null && !isAssignedTo(ticket, user)) {
            throw new AccessDeniedException("Access denied: ticket is assigned to another agent");
        }

        ResponsesEntity response = new ResponsesEntity();
        response.setTicket(ticket);
        response.setUser(user);
        response.setResponseText(responseText.trim());
        response.setCreatedAt(LocalDateTime.now());

        ResponsesEntity savedResponse = responsesRepository.save(response);

        if (user.getRole() == UsersEntity.Role.CUSTOMER && ticket.getStatus() == TicketsEntity.Status.Resolved) {
            ticket.setStatus(TicketsEntity.Status.InProgress);
            ticket.setResolvedAt(null);
            ticketsRepository.save(ticket);
        }

        return savedResponse;
    }

    public Map<String, Object> getStatusBreakdown() {
        List<TicketsEntity> allTickets = ticketsRepository.findAll();
        Map<String, Long> statusCounts = new HashMap<>();

        for (TicketsEntity.Status status : TicketsEntity.Status.values()) {
            long count = allTickets.stream()
                    .filter(ticket -> ticket.getStatus() == status)
                    .count();
            statusCounts.put(status.name(), count);
        }

        Map<String, Object> result = new HashMap<>();
        result.put("statusBreakdown", statusCounts);
        result.put("totalTickets", allTickets.size());
        return result;
    }

    public Map<String, Object> getResolutionTimeReport() {
        List<TicketsEntity> resolvedTickets = ticketsRepository.findByStatus(TicketsEntity.Status.Resolved);
        List<TicketsEntity> withTimestamps = resolvedTickets.stream()
                .filter(ticket -> ticket.getCreatedAt() != null && ticket.getResolvedAt() != null)
                .collect(Collectors.toList());

        double avgResolutionTime = withTimestamps.stream()
                .mapToDouble(ticket -> Math.max(0.0,
                        Duration.between(ticket.getCreatedAt(), ticket.getResolvedAt()).toMinutes() / 60.0))
                .average()
                .orElse(0.0);

        Map<String, Object> result = new HashMap<>();
        result.put("averageResolutionTimeHours", avgResolutionTime);
        result.put("resolvedTicketsCount", resolvedTickets.size());
        result.put("ticketsWithResolutionTimestamp", withTimestamps.size());
        return result;
    }

    public Map<String, Object> getAgentPerformance() {
        List<UsersEntity> agents = usersRepository.findByRole(UsersEntity.Role.AGENT);
        Map<String, Object> performance = new HashMap<>();

        for (UsersEntity agent : agents) {
            List<TicketsEntity> assignedTickets = ticketsRepository.findByAssignedAgent(agent);
            long resolvedCount = assignedTickets.stream()
                    .filter(ticket -> ticket.getStatus() == TicketsEntity.Status.Resolved
                            || ticket.getStatus() == TicketsEntity.Status.Closed)
                    .count();

            Map<String, Object> agentStats = new HashMap<>();
            agentStats.put("totalAssigned", assignedTickets.size());
            agentStats.put("resolved", resolvedCount);
            agentStats.put("resolutionRate",
                    assignedTickets.isEmpty() ? 0.0 : (double) resolvedCount / assignedTickets.size() * 100.0);

            String key = (agent.getName() != null && !agent.getName().isBlank()) ? agent.getName() : agent.getEmail();
            performance.put(key, agentStats);
        }

        return performance;
    }
}
