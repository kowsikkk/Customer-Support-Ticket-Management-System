package org.example.customersupportchat.service;

import org.example.customersupportchat.entity.UsersEntity;
import org.example.customersupportchat.repository.UsersRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class UsersService implements UserDetailsService {

    @Autowired
    UsersRepository usersRepository;

    private final PasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    public List<UsersEntity> fetchUsersDetails() {
        return usersRepository.findAll();
    }

    public UsersEntity insertUsersData(UsersEntity data) {
        if (data.getPasswordHash() == null || data.getPasswordHash().isEmpty()) {
            throw new IllegalArgumentException("Password cannot be null or empty");
        }
        data.setPasswordHash(passwordEncoder.encode(data.getPasswordHash()));
        return usersRepository.save(data);
    }

    public String deleteUsersData(Long id) {
        if(usersRepository.existsById(id)) {
            usersRepository.deleteById(id);
            return "Row deleted";
        }
        return "ID does not exist";
    }

    public String updateUsersData(Long id, UsersEntity data) {
        if(usersRepository.existsById(id)) {
            UsersEntity existingUser = usersRepository.findById(id).get();
            existingUser.setName(data.getName());
            existingUser.setEmail(data.getEmail());
            existingUser.setRole(data.getRole());

            if (data.getPasswordHash() != null && !data.getPasswordHash().isEmpty()) {
                existingUser.setPasswordHash(passwordEncoder.encode(data.getPasswordHash()));
            }
            
            usersRepository.save(existingUser);
            return "Row updated";
        }
        return "ID does not exist";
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
