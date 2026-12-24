package org.example.customersupportchat.controller;

import org.example.customersupportchat.entity.CategoryEntity;
import org.example.customersupportchat.service.CategoryService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/category")
public class CategoryController {
    @Autowired
    private CategoryService service;

    @GetMapping("/fetchKbCategorydetails")
    public List<CategoryEntity> fetchKbCategoryDetails(){
        return service.fetchKbCategoryDetails();
    }

    @PostMapping("/insertKbCategorydata")
    public CategoryEntity insertKbCategoryData(@RequestBody CategoryEntity data) {
        return service.insertKbCategoryData(data);
    }

    @DeleteMapping("/deleteKbCategorydata/{id}")
    public String deleteKbCategoryData(@PathVariable Long id) {
        return service.deleteKbCategoryData(id);
    }

    @PutMapping("/updateKbCategorydata/{id}")
    public CategoryEntity UpdateKbCategoryData(@PathVariable Long id, @RequestBody CategoryEntity data) {
        return service.updateKbCategoryData(id, data);
    }
}