package org.example.customersupportchat.repository;

import org.example.customersupportchat.entity.TicketsEntity;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface TicketsRepository extends JpaRepository<TicketsEntity,Long> {
    
    @Query("SELECT t FROM TicketsEntity t WHERE t.customer.email = :email ORDER BY t.createdAt DESC")
    List<TicketsEntity> findByCustomerEmail(@Param("email") String email);



    @Query("SELECT t FROM TicketsEntity t WHERE t.status = :status ORDER BY t.createdAt DESC")
    List<TicketsEntity> findByStatus(@Param("status") TicketsEntity.Status status);

    List<TicketsEntity> findByAssignedAgent(org.example.customersupportchat.entity.UsersEntity agent);
}
