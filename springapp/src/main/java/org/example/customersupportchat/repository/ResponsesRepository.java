package org.example.customersupportchat.repository;

import org.example.customersupportchat.entity.ResponsesEntity;
import org.example.customersupportchat.entity.TicketsEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ResponsesRepository extends JpaRepository<ResponsesEntity, Long> {
    List<ResponsesEntity> findByTicketOrderByCreatedAtAsc(TicketsEntity ticket);
    void deleteByTicket(TicketsEntity ticket);
}