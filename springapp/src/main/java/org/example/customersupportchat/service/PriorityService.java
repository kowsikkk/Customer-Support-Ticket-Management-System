package org.example.customersupportchat.service;

import org.example.customersupportchat.entity.PriorityEntity;
import org.example.customersupportchat.repository.PriorityRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class PriorityService {
    @Autowired
    PriorityRepository priorityRepository;

    public List<PriorityEntity> fetchPriorityDetails() {
        return priorityRepository.findAll();
    }

    public PriorityEntity insertPriorityData(PriorityEntity data) {
        return priorityRepository.save(data);
    }

    public String deletePriorityData(Long id) {
        if(priorityRepository.existsById(id))
        {
            priorityRepository.deleteById(id);
            return "Row will Deleted";
        }
        return "id is not exist";
    }

    public String updatePriorityData(Long id, PriorityEntity data) {
        if(priorityRepository.existsById(id))
        {
            priorityRepository.save(data);
            return "Row will Updated";
        }
        return "id is not exist";
    }
}
