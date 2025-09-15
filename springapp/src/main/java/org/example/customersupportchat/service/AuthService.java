package org.example.customersupportchat.service;

import org.example.customersupportchat.config.JwtUtil;
import org.example.customersupportchat.dto.AuthResponse;
import org.example.customersupportchat.dto.LoginRequest;
import org.example.customersupportchat.dto.RegisterRequest;
import org.example.customersupportchat.entity.UsersEntity;
import org.example.customersupportchat.repository.UsersRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
public class AuthService {

    private final UsersRepository usersRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;

    public AuthService(UsersRepository usersRepository, PasswordEncoder passwordEncoder, JwtUtil jwtUtil) {
        this.usersRepository = usersRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
    }

    public AuthResponse register(RegisterRequest request) {
        if (usersRepository.existsByEmail(request.getEmail())) {
            throw new RuntimeException("Email already exists");
        }

        UsersEntity user = new UsersEntity();
        user.setEmail(request.getEmail());
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setName(request.getName());
        String role = request.getRole() != null ? request.getRole().toUpperCase() : "CUSTOMER";
        user.setRole(UsersEntity.Role.valueOf(role));
        user.setCreatedAt(LocalDateTime.now());

        usersRepository.save(user);

        String token = jwtUtil.generateToken(user.getEmail(), user.getRole().name());
        AuthResponse response = new AuthResponse();
        response.setToken(token);
        response.setRole(user.getRole().name());
        response.setEmail(user.getEmail());
        response.setId(user.getId());
        return response;
    }

    public AuthResponse login(LoginRequest request) {
        UsersEntity user = usersRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new RuntimeException("Invalid credentials"));

        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new RuntimeException("Invalid credentials");
        }

        String token = jwtUtil.generateToken(user.getEmail(), user.getRole().name());
        AuthResponse response = new AuthResponse();
        response.setToken(token);
        response.setRole(user.getRole().name());
        response.setEmail(user.getEmail());
        response.setId(user.getId());
        return response;
    }
}
