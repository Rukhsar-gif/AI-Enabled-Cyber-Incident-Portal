
package com.threatmgmt.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Entity
@Table(name = "incidents")
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class Incident {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private String id;

    @NotBlank(message = "Title is required")
    private String title;

    @NotBlank(message = "Description is required")
    @Column(columnDefinition = "TEXT")
    private String description;

    private String location;

    private Double latitude;

    private Double longitude;

    private String severity;

    private String priority;

    private String category;

    private String status;

    private String reportedBy;

    private String assignedTo;

    private String assignedToName;

    private String department;

    private String affectedAsset;

    private String assetCriticality;

    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(
            name = "incident_tags",
            joinColumns = @JoinColumn(name = "incident_id")
    )
    @Column(name = "tag")
    private List<String> tags;

    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(
            name = "incident_related",
            joinColumns = @JoinColumn(name = "incident_id")
    )
    @Column(name = "related_id")
    private List<String> relatedIncidentIds;

    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(
            name = "incident_watchers",
            joinColumns = @JoinColumn(name = "incident_id")
    )
    @Column(name = "watcher")
    private List<String> watchers;

    @ElementCollection(fetch = FetchType.LAZY)
    @CollectionTable(
            name = "incident_checklists",
            joinColumns = @JoinColumn(name = "incident_id")
    )
    private List<ChecklistItem> checklist;

    @Column(columnDefinition = "TEXT")
    private String aiSummary;

    private String aiPredictedCategory;

    private Double aiConfidenceScore;

    private String aiPredictedSeverity;

    private Integer aiSuggestedRiskScore;

    private String aiSuggestedPriority;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private List<String> aiMatchedIndicators;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private List<String> aiRecommendations;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private Map<String, Double> aiCategoryProbabilities;

    @Builder.Default
    private boolean aiReviewed = false;

    private String aiReviewedBy;

    private LocalDateTime aiReviewedAt;

    private int riskScore;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    private LocalDateTime resolvedAt;

    @PrePersist
    protected void onCreate() {
        if (createdAt == null) {
            createdAt = LocalDateTime.now();
        }

        updatedAt = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }
}
