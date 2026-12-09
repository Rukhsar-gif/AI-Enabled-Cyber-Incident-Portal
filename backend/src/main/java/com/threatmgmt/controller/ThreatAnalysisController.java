package com.threatmgmt.controller;

import com.threatmgmt.dto.ThreatAnalysisRequest;
import com.threatmgmt.dto.ThreatAnalysisResponse;
import com.threatmgmt.service.ThreatAnalysisService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/analysis")
@RequiredArgsConstructor
public class ThreatAnalysisController {

    private final ThreatAnalysisService threatAnalysisService;

    @PostMapping("/analyze")
    public ResponseEntity<ThreatAnalysisResponse> analyzeThreat(
            @Valid @RequestBody ThreatAnalysisRequest request) {
        return ResponseEntity.ok(threatAnalysisService.analyze(request));
    }

    @GetMapping("/recommendations")
    public ResponseEntity<List<String>> getRecommendations(
            @RequestParam(required = false, defaultValue = "OTHER") String category,
            @RequestParam(required = false, defaultValue = "MEDIUM") String severity) {
        return ResponseEntity.ok(threatAnalysisService.generateRecommendations(category, severity));
    }
}
