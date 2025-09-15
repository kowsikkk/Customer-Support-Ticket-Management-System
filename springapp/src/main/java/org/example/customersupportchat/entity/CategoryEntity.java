package org.example.customersupportchat.entity;

import jakarta.persistence.*;
import lombok.Data;

@Entity
@Table(name = "categories")
@Data
public class CategoryEntity {
    @Id
    private Long id;

    @Column(nullable = false, unique = true, length = 255)
    private String name;
}
