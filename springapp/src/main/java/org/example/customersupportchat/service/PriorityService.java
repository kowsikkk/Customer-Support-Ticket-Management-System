package org.example.customersupportchat.service;

import org.example.customersupportchat.entity.PriorityEntity;
import org.example.customersupportchat.repository.PriorityRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.NoSuchElementException;

@Service
public class PriorityService {
    @Autowired
    PriorityRepository priorityRepository;

    public List<PriorityEntity> fetchPriorityDetails() {
        return priorityRepository.findAll();
    }

    public PriorityEntity insertPriorityData(PriorityEntity data) {
        if (data.getName() == null || data.getName().isBlank()) {
            throw new IllegalArgumentException("Priority name is required");
        }
        data.setName(data.getName().trim());
        return priorityRepository.save(data);
    }

    public String deletePriorityData(Long id) {
        if (!priorityRepository.existsById(id)) {
            throw new NoSuchElementException("Priority not found");
        }
        priorityRepository.deleteById(id);
        return "Priority deleted successfully";
    }

    public PriorityEntity updatePriorityData(Long id, PriorityEntity data) {
        PriorityEntity existing = priorityRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Priority not found"));
        if (data.getName() == null || data.getName().isBlank()) {
            throw new IllegalArgumentException("Priority name is required");
        }
        existing.setName(data.getName().trim());
        return priorityRepository.save(existing);
    }
}
