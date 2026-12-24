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
public class ConfigController {

    @Autowired
    private CategoryService categoryService;

    @Autowired
    private PriorityService priorityService;

    @GetMapping("/categories")
    public ResponseEntity<List<CategoryEntity>> getAllCategories() {
        return ResponseEntity.ok(categoryService.fetchKbCategoryDetails());
    }

    @PostMapping("/categories")
    public ResponseEntity<CategoryEntity> createCategory(@RequestBody CategoryEntity category) {
        return ResponseEntity.ok(categoryService.insertKbCategoryData(category));
    }

    @GetMapping("/priorities")
    public ResponseEntity<List<PriorityEntity>> getAllPriorities() {
        return ResponseEntity.ok(priorityService.fetchPriorityDetails());
    }

    @PostMapping("/priorities")
    public ResponseEntity<PriorityEntity> createPriority(@RequestBody PriorityEntity priority) {
        return ResponseEntity.ok(priorityService.insertPriorityData(priority));
    }
}