package org.example.customersupportchat.repository;

import org.example.customersupportchat.entity.KbArticlesEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface KbArticlesRepository extends JpaRepository<KbArticlesEntity,Long> {
}
