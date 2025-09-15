package org.example.customersupportchat.entity;

import jakarta.persistence.*;
import lombok.Data;

@Entity
@Table(name = "kb_articles")
@Data
public class KbArticlesEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 255)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String content;
}
