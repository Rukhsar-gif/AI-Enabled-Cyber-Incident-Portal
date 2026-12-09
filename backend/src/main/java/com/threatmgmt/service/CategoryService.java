package com.threatmgmt.service;

import com.threatmgmt.exception.ResourceNotFoundException;
import com.threatmgmt.model.Category;
import com.threatmgmt.repository.CategoryRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

@Service
@RequiredArgsConstructor
@Slf4j
public class CategoryService {

    private final CategoryRepository categoryRepository;

    public List<Category> getAll(boolean includeInactive) {
        return includeInactive
                ? categoryRepository.findAllByOrderByNameAsc()
                : categoryRepository.findByActiveTrueOrderByNameAsc();
    }

    @Transactional
    public Category create(Category request) {
        String name = normalizeName(request.getName());

        if (categoryRepository.existsByNameIgnoreCase(name)) {
            throw new IllegalArgumentException("Category already exists: " + name);
        }

        Category saved = categoryRepository.save(Category.builder()
                .name(name)
                .description(trimToNull(request.getDescription()))
                .active(true)
                .build());

        log.info("Created incident category: {}", saved.getName());
        return saved;
    }

    @Transactional
    public Category update(String id, Category request) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category", "id", id));

        String name = normalizeName(request.getName());

        categoryRepository.findByNameIgnoreCase(name)
                .filter(existing -> !existing.getId().equals(id))
                .ifPresent(existing -> {
                    throw new IllegalArgumentException("Category already exists: " + name);
                });

        category.setName(name);
        category.setDescription(trimToNull(request.getDescription()));
        category.setActive(request.isActive());

        return categoryRepository.save(category);
    }

    // Categories are soft-deleted (deactivated) so existing incidents that
    // already use the category keep a valid value.
    @Transactional
    public Category deactivate(String id) {
        Category category = categoryRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Category", "id", id));

        category.setActive(false);
        return categoryRepository.save(category);
    }

    private String normalizeName(String raw) {
        if (raw == null || raw.isBlank()) {
            throw new IllegalArgumentException("Category name is required");
        }
        return raw.trim().toUpperCase(Locale.ROOT).replaceAll("[\\s-]+", "_");
    }

    private String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
