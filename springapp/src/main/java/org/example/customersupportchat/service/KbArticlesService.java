package org.example.customersupportchat.service;

import org.example.customersupportchat.entity.KbArticlesEntity;
import org.example.customersupportchat.repository.KbArticlesRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.NoSuchElementException;

@Service
public class KbArticlesService {
    @Autowired
    KbArticlesRepository kbArticlesRepository;

    public List<KbArticlesEntity> fetchKbArticlesDetails() {
        return kbArticlesRepository.findAll();
    }

    public KbArticlesEntity fetchKbArticleById(Long id) {
        return kbArticlesRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Article not found"));
    }

    public KbArticlesEntity insertKbArticlesData(KbArticlesEntity data) {
        if (data.getTitle() == null || data.getTitle().isBlank()
                || data.getContent() == null || data.getContent().isBlank()) {
            throw new IllegalArgumentException("Article title and content are required");
        }
        data.setTitle(data.getTitle().trim());
        data.setContent(data.getContent().trim());
        return kbArticlesRepository.save(data);
    }

    public String deleteKbArticlesData(Long id) {
        if (!kbArticlesRepository.existsById(id)) {
            throw new NoSuchElementException("Article not found");
        }
        kbArticlesRepository.deleteById(id);
        return "Article deleted successfully";
    }

    public KbArticlesEntity updateKbArticlesData(Long id, KbArticlesEntity data) {
        KbArticlesEntity existing = kbArticlesRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Article not found"));
        if (data.getTitle() == null || data.getTitle().isBlank()
                || data.getContent() == null || data.getContent().isBlank()) {
            throw new IllegalArgumentException("Article title and content are required");
        }
        existing.setTitle(data.getTitle().trim());
        existing.setContent(data.getContent().trim());
        return kbArticlesRepository.save(existing);
    }
}
