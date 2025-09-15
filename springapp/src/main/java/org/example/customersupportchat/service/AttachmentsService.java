package org.example.customersupportchat.service;

import org.example.customersupportchat.entity.AttachmentsEntity;
import org.example.customersupportchat.repository.AttachmentsRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class AttachmentsService {
    @Autowired
    AttachmentsRepository attachmentsRepository;

    public List<AttachmentsEntity> fetchKbAttachmentsDetails() {
        return attachmentsRepository.findAll();
    }

    public AttachmentsEntity insertKbAttachmentsData(AttachmentsEntity data) {
        return attachmentsRepository.save(data);
    }

    public String deleteKbAttachmentsData(Long id) {
        attachmentsRepository.deleteById(id);
        return "Attachment deleted successfully";
    }

    public String updateKbAttachmentsData(Long id, AttachmentsEntity data) {
        if (attachmentsRepository.existsById(id)) {
            data.setId(id);
            attachmentsRepository.save(data);
            return "Attachment updated successfully";
        }
        return "Attachment not found";
    }
}