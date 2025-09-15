package org.example.customersupportchat.controller;


import org.example.customersupportchat.entity.UsersEntity;
import org.example.customersupportchat.service.UsersService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/users")
public class UsersController {
    @Autowired
    UsersService service;

    @GetMapping("/fetchUsersdetails")
    public List<UsersEntity> fetchUsersDetails(){
        return service.fetchUsersDetails();
    }

    @PostMapping("/insertUsersdata")
    public UsersEntity insertUsersData(@RequestBody Map<String, Object> userData) {
        UsersEntity user = new UsersEntity();
        user.setName((String) userData.get("name"));
        user.setEmail((String) userData.get("email"));
        user.setPasswordHash((String) userData.get("password"));
        user.setRole(UsersEntity.Role.valueOf((String) userData.get("role")));
        user.setCreatedAt(LocalDateTime.now());
        return service.insertUsersData(user);
    }

    @DeleteMapping("/deleteUsersdata/{id}")
    public String deleteUsersData(@PathVariable Long id) {
        return service.deleteUsersData(id);
    }

    @PutMapping("/updateUsersdata/{id}")
    public String UpdateUsersData(@PathVariable Long id, @RequestBody Map<String, Object> userData) {
        UsersEntity user = new UsersEntity();
        user.setId(id);
        user.setName((String) userData.get("name"));
        user.setEmail((String) userData.get("email"));
        user.setRole(UsersEntity.Role.valueOf((String) userData.get("role")));

        if (userData.get("password") != null && !userData.get("password").toString().isEmpty()) {
            user.setPasswordHash((String) userData.get("password"));
        }
        
        return service.updateUsersData(id, user);
    }
}
