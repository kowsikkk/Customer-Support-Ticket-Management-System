package org.example.customersupportchat.dto;

import lombok.Data;

@Data
public class AuthResponse {
    private String token;
    private String role;
    private String email;
    private Long id;
}
