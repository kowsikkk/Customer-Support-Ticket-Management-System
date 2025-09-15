package org.example.customersupportchat.controller;

import org.example.customersupportchat.entity.ResponsesEntity;
import org.example.customersupportchat.service.ResponsesService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/responses")
public class ResponsesController {
    @Autowired
    ResponsesService service;

    @GetMapping("/fetchResponsesdetails")
    public List<ResponsesEntity> fetchResponsesDetails(){
        return service.fetchResponsesDetails();
    }

    @PostMapping("/insertResponsesdata")
    public ResponsesEntity insertResponsesData(@RequestBody ResponsesEntity data) {
        return service.insertResponsesData(data);
    }

    @DeleteMapping("/deleteResponsesdata/{id}")
    public String deleteResponsesData(@PathVariable Long id) {
        return service.deleteResponsesData(id);
    }

    @PutMapping("/updateResponsesdata/{id}")
    public String UpdateResponsesData(@PathVariable Long id,@RequestBody ResponsesEntity data) {
        return service.updateResponsesData(id,data);
    }
}