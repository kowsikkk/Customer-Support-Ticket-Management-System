package org.example.customersupportchat.controller;

import org.example.customersupportchat.entity.CategoryEntity;
import org.example.customersupportchat.entity.PriorityEntity;
import org.example.customersupportchat.service.CategoryService;
import org.example.customersupportchat.service.PriorityService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/config")
@CrossOrigin(origins = "http://localhost:3000")
public class ConfigController {

    @Autowired
    private CategoryService categoryService;

    @Autowired
    private PriorityService priorityService;

    @GetMapping("/categories")
    public ResponseEntity<List<CategoryEntity>> getAllCategories() {
        return ResponseEntity.ok(categoryService.fetchKbCategoryDetails());
    }

    @GetMapping("/priorities")
    public ResponseEntity<List<PriorityEntity>> getAllPriorities() {
        return ResponseEntity.ok(priorityService.fetchPriorityDetails());
    }
}