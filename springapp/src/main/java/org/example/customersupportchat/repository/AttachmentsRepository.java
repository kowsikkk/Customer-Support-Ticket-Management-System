package org.example.customersupportchat.repository;

import org.example.customersupportchat.entity.AttachmentsEntity;
import org.example.customersupportchat.entity.TicketsEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AttachmentsRepository extends JpaRepository<AttachmentsEntity, Long> {
    void deleteByTicket(TicketsEntity ticket);
}