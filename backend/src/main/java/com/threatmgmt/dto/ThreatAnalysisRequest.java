package com.threatmgmt.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ThreatAnalysisRequest {

    @NotBlank(message = "Text to analyze is required")
    private String text;

    private String title;
    private String currentCategory;
    private String currentSeverity;
    private String affectedAsset;
}
