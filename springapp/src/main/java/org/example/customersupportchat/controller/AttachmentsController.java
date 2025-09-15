package org.example.customersupportchat.controller;

import org.example.customersupportchat.entity.AttachmentsEntity;
import org.example.customersupportchat.service.AttachmentsService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/attachments")
public class AttachmentsController {
    @Autowired
    private AttachmentsService service;

    @GetMapping("/fetchKbAttachmentsdetails")
    public List<AttachmentsEntity> fetchKbAttachmentsDetails(){
        return service.fetchKbAttachmentsDetails();
    }

    @PostMapping("/insertKbAttachmentsdata")
    public AttachmentsEntity insertKbAttachmentsData(@RequestBody AttachmentsEntity data) {
        return service.insertKbAttachmentsData(data);
    }

    @DeleteMapping("/deleteKbAttachmentsdata/{id}")
    public String deleteKbAttachmentsData(@PathVariable Long id) {
        return service.deleteKbAttachmentsData(id);
    }

    @PutMapping("/updateKbAttachmentsdata/{id}")
    public String UpdateKbAttachmentsData(@PathVariable Long id,@RequestBody AttachmentsEntity data) {
        return service.updateKbAttachmentsData(id,data);
    }
}