package org.example.customersupportchat.service;

import org.example.customersupportchat.entity.CategoryEntity;
import org.example.customersupportchat.repository.CategoryRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class CategoryService {
    @Autowired
    CategoryRepository categoryRepository;
    
    public List<CategoryEntity> fetchKbCategoryDetails() {
        return categoryRepository.findAll();
    }

    public CategoryEntity insertKbCategoryData(CategoryEntity data) {
        return categoryRepository.save(data);
    }

    public String deleteKbCategoryData(Long id) {
        if(categoryRepository.existsById(id))
        {
            categoryRepository.deleteById(id);
            return "Row will Deleted";
        }
        return "id is not exist";
    }

    public String updateKbCategoryData(Long id, CategoryEntity data) {
        if(categoryRepository.existsById(id))
        {
            categoryRepository.save(data);
            return "Row will Updated";
        }
        return "id is not exist";
    }
}
