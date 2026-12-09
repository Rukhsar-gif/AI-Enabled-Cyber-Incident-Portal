package com.threatmgmt.controller;

import com.threatmgmt.model.Category;
import com.threatmgmt.service.CategoryService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/categories")
@RequiredArgsConstructor
public class CategoryController {

    private final CategoryService categoryService;

    // Any signed-in user can list active categories (for the report form).
    // Administrators can also request inactive ones for the management page.
    @GetMapping
    public ResponseEntity<List<Category>> list(
            @RequestParam(defaultValue = "false") boolean includeInactive,
            org.springframework.security.core.Authentication authentication) {

        boolean admin = authentication.getAuthorities().stream().anyMatch(a ->
                "ROLE_ADMIN".equals(a.getAuthority())
                        || "ROLE_SUPER_ADMIN".equals(a.getAuthority()));

        return ResponseEntity.ok(categoryService.getAll(includeInactive && admin));
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    public ResponseEntity<Category> create(@Valid @RequestBody Category category) {
        return ResponseEntity.status(201).body(categoryService.create(category));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    public ResponseEntity<Category> update(
            @PathVariable String id,
            @Valid @RequestBody Category category) {
        return ResponseEntity.ok(categoryService.update(id, category));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasAnyRole('ADMIN','SUPER_ADMIN')")
    public ResponseEntity<Category> deactivate(@PathVariable String id) {
        return ResponseEntity.ok(categoryService.deactivate(id));
    }
}
