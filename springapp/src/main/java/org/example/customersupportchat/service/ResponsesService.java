package org.example.customersupportchat.service;

import org.example.customersupportchat.entity.ResponsesEntity;
import org.example.customersupportchat.repository.ResponsesRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class ResponsesService {
    @Autowired
    ResponsesRepository responsesRepository;

    public List<ResponsesEntity> fetchResponsesDetails() {
        return responsesRepository.findAll();
    }

    public ResponsesEntity insertResponsesData(ResponsesEntity data) {
        return responsesRepository.save(data);
    }

    public String deleteResponsesData(Long id) {
        responsesRepository.deleteById(id);
        return "Response deleted successfully";
    }

    public String updateResponsesData(Long id, ResponsesEntity data) {
        if (responsesRepository.existsById(id)) {
            data.setId(id);
            responsesRepository.save(data);
            return "Response updated successfully";
        }
        return "Response not found";
    }
}