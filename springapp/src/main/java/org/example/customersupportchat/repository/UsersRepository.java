package org.example.customersupportchat.repository;

import org.example.customersupportchat.entity.UsersEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UsersRepository extends JpaRepository<UsersEntity,Long> {
    Optional<UsersEntity> findByEmail(String email);
    boolean existsByEmail(String email);
    List<UsersEntity> findByRole(org.example.customersupportchat.entity.UsersEntity.Role role);

}

