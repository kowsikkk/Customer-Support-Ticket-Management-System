package org.example.customersupportchat.controller;

import org.example.customersupportchat.entity.KbArticlesEntity;
import org.example.customersupportchat.service.KbArticlesService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/kbArticles")
public class KbArticlesController {
    @Autowired
    KbArticlesService service;

    @GetMapping("/fetchKbArticlesdetails")
    public List<KbArticlesEntity> fetchKbArticlesDetails(){
        return service.fetchKbArticlesDetails();
    }

    @PostMapping("/insertKbArticlesdata")
    public KbArticlesEntity insertKbArticlesData(@RequestBody KbArticlesEntity data) {
        return service.insertKbArticlesData(data);
    }

    @DeleteMapping("/deleteKbArticlesdata/{id}")
    public String deleteKbArticlesData(@PathVariable Long id) {
        return service.deleteKbArticlesData(id);
    }

    @PutMapping("/updateKbArticlesdata/{id}")
    public String UpdateKbArticlesData(@PathVariable Long id,@RequestBody KbArticlesEntity data) {
        return service.updateKbArticlesData(id,data);
    }
}
