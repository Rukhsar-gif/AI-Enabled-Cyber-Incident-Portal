package com.threatmgmt.service;

import com.threatmgmt.dto.ThreatAnalysisRequest;
import com.threatmgmt.dto.ThreatAnalysisResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class ThreatAnalysisServiceTest {

    private ThreatAnalysisService service;

    @BeforeEach
    void setUp() {
        service = new ThreatAnalysisService();
    }

    @Test
    void testPhishingClassification() {
        ThreatAnalysisRequest req = ThreatAnalysisRequest.builder()
                .title("Urgent: Account Verification Required")
                .text("A suspicious spoofed email was sent requesting urgent password reset link and credential harvesting.")
                .affectedAsset("Defence Mail Gateway")
                .build();

        ThreatAnalysisResponse resp = service.analyze(req);

        assertEquals("PHISHING", resp.getPredictedCategory());
        assertTrue(resp.getConfidenceScore() >= 0.70);
        assertNotNull(resp.getExplanation());
        assertFalse(resp.getRecommendations().isEmpty());
    }

    @Test
    void testRansomwareClassification() {
        ThreatAnalysisRequest req = ThreatAnalysisRequest.builder()
                .title("Files encrypted with .locked extension")
                .text("All servers display ransom note demanding bitcoin payment. Vssadmin shadow copies deleted.")
                .affectedAsset("Classified Database Server")
                .build();

        ThreatAnalysisResponse resp = service.analyze(req);

        assertEquals("RANSOMWARE", resp.getPredictedCategory());
        assertEquals("CRITICAL", resp.getPredictedSeverity());
        assertEquals("P1", resp.getSuggestedPriority());
        assertTrue(resp.getSuggestedRiskScore() >= 75);
        assertTrue(resp.getRecommendations().stream().anyMatch(r -> r.contains("disconnect") || r.contains("Ethernet")));
    }

    @Test
    void testDataBreachClassification() {
        ThreatAnalysisRequest req = ThreatAnalysisRequest.builder()
                .title("Bulk export of sensitive data detected")
                .text("High volume of classified files exfiltrated via unauthorized download to external IP 198.51.100.4.")
                .build();

        ThreatAnalysisResponse resp = service.analyze(req);

        assertEquals("DATA_BREACH", resp.getPredictedCategory());
        assertTrue(resp.getMatchedIndicators().stream().anyMatch(i -> i.contains("198.51.100.4")));
    }

    @Test
    void testSafetyRecommendationsExistForCategories() {
        List<String> phishingRecs = service.generateRecommendations("PHISHING", "MEDIUM");
        assertNotNull(phishingRecs);
        assertFalse(phishingRecs.isEmpty());

        List<String> dosRecs = service.generateRecommendations("DENIAL_OF_SERVICE", "HIGH");
        assertNotNull(dosRecs);
        assertTrue(dosRecs.stream().anyMatch(r -> r.contains("DDoS") || r.contains("scrubbing") || r.contains("Emergency")));
    }
}
