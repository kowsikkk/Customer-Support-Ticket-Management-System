package org.example.customersupportchat.entity;

import com.fasterxml.jackson.annotation.JsonValue;
import jakarta.persistence.*;
import lombok.Data;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;
import java.util.List;

@Entity
@Table(name = "tickets")
@Data
public class TicketsEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 255)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @ManyToOne
    @JoinColumn(name = "category_id")
    private CategoryEntity category;

    @ManyToOne
    @JoinColumn(name = "priority_id")
    private PriorityEntity priority;

    @ManyToOne
    @JoinColumn(name = "customer_id", nullable = false)
    private UsersEntity customer;

    @ManyToOne
    @JoinColumn(name = "assigned_agent_id")
    private UsersEntity assignedAgent;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Status status = Status.New;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "resolved_at")
    private LocalDateTime resolvedAt;

    @Transient
    private List<ResponsesEntity> responses;

    public enum Status {
        New("New"),
        InProgress("In Progress"),
        Resolved("Resolved"),
        Closed("Closed");

        private final String value;

        Status(String value) {
            this.value = value;
        }

        @JsonValue
        public String getValue() {
            return value;
        }

        public static Status fromString(String statusStr) {
            if (statusStr == null || statusStr.isBlank()) {
                throw new IllegalArgumentException("Status cannot be empty");
            }
            return switch (statusStr.trim()) {
                case "New" -> New;
                case "In Progress", "InProgress" -> InProgress;
                case "Resolved" -> Resolved;
                case "Closed" -> Closed;
                default -> throw new IllegalArgumentException("Invalid status: " + statusStr);
            };
        }
    }
}
