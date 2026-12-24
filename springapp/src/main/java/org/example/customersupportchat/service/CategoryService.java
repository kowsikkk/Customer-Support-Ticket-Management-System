package org.example.customersupportchat.service;

import org.example.customersupportchat.entity.CategoryEntity;
import org.example.customersupportchat.repository.CategoryRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.NoSuchElementException;

@Service
public class CategoryService {
    @Autowired
    CategoryRepository categoryRepository;

    public List<CategoryEntity> fetchKbCategoryDetails() {
        return categoryRepository.findAll();
    }

    public CategoryEntity insertKbCategoryData(CategoryEntity data) {
        if (data.getName() == null || data.getName().isBlank()) {
            throw new IllegalArgumentException("Category name is required");
        }
        data.setName(data.getName().trim());
        return categoryRepository.save(data);
    }

    public String deleteKbCategoryData(Long id) {
        if (!categoryRepository.existsById(id)) {
            throw new NoSuchElementException("Category not found");
        }
        categoryRepository.deleteById(id);
        return "Category deleted successfully";
    }

    public CategoryEntity updateKbCategoryData(Long id, CategoryEntity data) {
        CategoryEntity existing = categoryRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Category not found"));
        if (data.getName() == null || data.getName().isBlank()) {
            throw new IllegalArgumentException("Category name is required");
        }
        existing.setName(data.getName().trim());
        return categoryRepository.save(existing);
    }
}
