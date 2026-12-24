package org.example.customersupportchat.controller;

import org.example.customersupportchat.entity.PriorityEntity;
import org.example.customersupportchat.service.PriorityService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/priority")
public class PriorityController {
    @Autowired
    PriorityService service;

    @GetMapping("/fetchPrioritydetails")
    public List<PriorityEntity> fetchPriorityDetails(){
        return service.fetchPriorityDetails();
    }

    @PostMapping("/insertPrioritydata")
    public PriorityEntity insertPriorityData(@RequestBody PriorityEntity data) {
        return service.insertPriorityData(data);
    }

    @DeleteMapping("/deletePrioritydata/{id}")
    public String deletePriorityData(@PathVariable Long id) {
        return service.deletePriorityData(id);
    }

    @PutMapping("/updatePrioritydata/{id}")
    public PriorityEntity UpdatePriorityData(@PathVariable Long id, @RequestBody PriorityEntity data) {
        return service.updatePriorityData(id, data);
    }
}