package com.threatmgmt.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ThreatAnalysisResponse {

    private String predictedCategory;
    private double confidenceScore; // e.g. 0.88 for 88%
    private String predictedSeverity; // LOW, MEDIUM, HIGH, CRITICAL
    private int suggestedRiskScore; // 0-100
    private String suggestedPriority; // P1, P2, P3, P4
    private List<String> matchedIndicators;
    private String explanation;
    private List<String> recommendations;
    private Map<String, Double> categoryProbabilities;
}
