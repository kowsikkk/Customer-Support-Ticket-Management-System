package org.example.customersupportchat.service;

import org.example.customersupportchat.entity.KbArticlesEntity;
import org.example.customersupportchat.repository.KbArticlesRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class KbArticlesService {
    @Autowired
    KbArticlesRepository kbArticlesRepository;

    public List<KbArticlesEntity> fetchKbArticlesDetails() {
        return kbArticlesRepository.findAll();
    }

    public KbArticlesEntity insertKbArticlesData(KbArticlesEntity data) {
        return kbArticlesRepository.save(data);
    }

    public String deleteKbArticlesData(Long id) {
        if(kbArticlesRepository.existsById(id))
        {
            kbArticlesRepository.deleteById(id);
            return "Row will Deleted";
        }
        return "id is not exist";
    }

    public String updateKbArticlesData(Long id, KbArticlesEntity data) {
        if(kbArticlesRepository.existsById(id))
        {
            kbArticlesRepository.save(data);
            return "Row will Updated";
        }
        return "id is not exist";
    }
}
