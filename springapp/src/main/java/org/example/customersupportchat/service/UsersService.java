package org.example.customersupportchat.service;

import org.example.customersupportchat.entity.UsersEntity;
import org.example.customersupportchat.repository.UsersRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Locale;
import java.util.NoSuchElementException;

@Service
public class UsersService implements UserDetailsService {

    @Autowired
    UsersRepository usersRepository;

    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    public List<UsersEntity> fetchUsersDetails() {
        return usersRepository.findAll();
    }

    public UsersEntity fetchUserById(Long id) {
        return usersRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("User not found"));
    }

    public UsersEntity insertUsersData(UsersEntity data) {
        if (data.getEmail() == null || data.getEmail().isBlank()) {
            throw new IllegalArgumentException("Email is required");
        }
        if (data.getPasswordHash() == null || data.getPasswordHash().length() < 6) {
            throw new IllegalArgumentException("Password must be at least 6 characters long");
        }
        if (data.getRole() == null) {
            throw new IllegalArgumentException("Role is required");
        }

        String normalizedEmail = data.getEmail().trim().toLowerCase(Locale.ROOT);
        if (usersRepository.existsByEmail(normalizedEmail)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email already exists");
        }

        data.setEmail(normalizedEmail);
        if (data.getName() != null) {
            data.setName(data.getName().trim());
        }
        data.setPasswordHash(passwordEncoder.encode(data.getPasswordHash()));
        return usersRepository.save(data);
    }

    public String deleteUsersData(Long id) {
        if (!usersRepository.existsById(id)) {
            throw new NoSuchElementException("User not found");
        }
        usersRepository.deleteById(id);
        return "User deleted successfully";
    }

    public String updateUsersData(Long id, UsersEntity data) {
        UsersEntity existingUser = usersRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("User not found"));

        if (data.getEmail() == null || data.getEmail().isBlank()) {
            throw new IllegalArgumentException("Email is required");
        }
        if (data.getRole() == null) {
            throw new IllegalArgumentException("Role is required");
        }

        String normalizedEmail = data.getEmail().trim().toLowerCase(Locale.ROOT);
        if (!existingUser.getEmail().equalsIgnoreCase(normalizedEmail)
                && usersRepository.existsByEmail(normalizedEmail)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email already exists");
        }

        existingUser.setName(data.getName() != null ? data.getName().trim() : null);
        existingUser.setEmail(normalizedEmail);
        existingUser.setRole(data.getRole());

        if (data.getPasswordHash() != null && !data.getPasswordHash().isEmpty()) {
            if (data.getPasswordHash().length() < 6) {
                throw new IllegalArgumentException("Password must be at least 6 characters long");
            }
            existingUser.setPasswordHash(passwordEncoder.encode(data.getPasswordHash()));
        }

        usersRepository.save(existingUser);
        return "User updated successfully";
    }

    @Override
    public UserDetails loadUserByUsername(String email) throws UsernameNotFoundException {
        UsersEntity user = usersRepository.findByEmail(email)
                .orElseThrow(() -> new UsernameNotFoundException("User not found"));
        return org.springframework.security.core.userdetails.User
                .withUsername(user.getEmail())
                .password(user.getPasswordHash())
                .roles(user.getRole().name())
                .build();
    }
}
