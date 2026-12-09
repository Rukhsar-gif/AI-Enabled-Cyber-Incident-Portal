
package com.threatmgmt.service;

import com.threatmgmt.dto.AnalyticsStatsResponse;
import com.threatmgmt.dto.ThreatAnalysisResponse;
import com.threatmgmt.exception.ResourceNotFoundException;
import com.threatmgmt.model.ChecklistItem;
import com.threatmgmt.model.Incident;
import com.threatmgmt.model.IncidentSearchDoc;
import com.threatmgmt.repository.IncidentRepository;
import com.threatmgmt.repository.IncidentSearchRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class IncidentService {

    private final IncidentRepository incidentRepo;
    private final AuditLogService auditLogService;
    private final NotificationService notificationService;
    private final IncidentCollaborationPublisher collaborationPublisher;

    @Autowired(required = false)
    private IncidentSearchRepository searchRepo;

    @Autowired(required = false)
    private ElasticsearchSyncService elasticsearchSyncService;

    @Autowired(required = false)
    private ThreatAnalysisService threatAnalysisService;

    // =========================================================
    // CREATE INCIDENT
    // =========================================================

    public Incident createIncident(Incident incident) {

        // Never trust workflow fields supplied by the client.
        incident.setId(null);
        incident.setCreatedAt(LocalDateTime.now());
        incident.setStatus("OPEN");
        incident.setResolvedAt(null);
        incident.setAiReviewed(false);
        incident.setAiReviewedBy(null);
        incident.setAiReviewedAt(null);

        if ((incident.getAiSummary() == null || incident.getAiSummary().isBlank())
                && threatAnalysisService != null) {

            try {
                String fullText =
                        (incident.getTitle() != null
                                ? incident.getTitle() + ". "
                                : "")
                                + (incident.getDescription() != null
                                ? incident.getDescription()
                                : "");

                ThreatAnalysisResponse analysis =
                        threatAnalysisService.analyzeText(fullText);

                incident.setAiSummary(analysis.getExplanation());
                incident.setAiPredictedCategory(analysis.getPredictedCategory());
                incident.setAiConfidenceScore(analysis.getConfidenceScore());
                incident.setAiPredictedSeverity(analysis.getPredictedSeverity());
                incident.setAiSuggestedRiskScore(analysis.getSuggestedRiskScore());
                incident.setAiSuggestedPriority(analysis.getSuggestedPriority());
                incident.setAiMatchedIndicators(analysis.getMatchedIndicators());
                incident.setAiRecommendations(analysis.getRecommendations());
                incident.setAiCategoryProbabilities(analysis.getCategoryProbabilities());

                if (incident.getCategory() == null
                        || incident.getCategory().isBlank()
                        || "OTHER".equalsIgnoreCase(incident.getCategory())) {

                    incident.setCategory(analysis.getPredictedCategory());
                }

            } catch (Exception e) {
                log.warn(
                        "Auto AI threat analysis failed during incident creation: {}",
                        e.getMessage()
                );
            }
        }

        incident.setRiskScore(calculateRiskScore(incident));

        if (incident.getPriority() == null
                || incident.getPriority().isEmpty()) {
            incident.setPriority(calculatePriority(incident));
        }

        if (incident.getDepartment() == null
                || incident.getDepartment().isEmpty()) {
            incident.setDepartment("SOC Team");
        }

        if (incident.getChecklist() == null
                || incident.getChecklist().isEmpty()) {
            incident.setChecklist(generateDefaultChecklist(incident));
        }

        Incident saved = incidentRepo.save(incident);

        log.info(
                "Created incident: {} with risk score: {} and priority: {}",
                saved.getId(),
                saved.getRiskScore(),
                saved.getPriority()
        );

        indexToElasticsearch(saved);

        auditLogService.logEvent(
                saved.getId(),
                saved.getReportedBy(),
                saved.getReportedBy(),
                "INCIDENT_CREATED",
                "Incident reported by "
                        + saved.getReportedBy()
                        + ": "
                        + saved.getTitle(),
                null
        );

        return saved;
    }

    // =========================================================
    // SAVE AI THREAT ASSESSMENT
    // =========================================================

    @Transactional
    public Incident saveAiAssessment(
            String id,
            ThreatAnalysisResponse analysis,
            String updatedBy) {

        if (analysis == null) {
            throw new IllegalArgumentException(
                    "AI analysis result cannot be null"
            );
        }

        Incident incident = findById(id);

        incident.setAiSummary(analysis.getExplanation());
        incident.setAiPredictedCategory(analysis.getPredictedCategory());
        incident.setAiConfidenceScore(analysis.getConfidenceScore());
        incident.setAiPredictedSeverity(analysis.getPredictedSeverity());
        incident.setAiSuggestedRiskScore(analysis.getSuggestedRiskScore());
        incident.setAiSuggestedPriority(analysis.getSuggestedPriority());
        incident.setAiMatchedIndicators(analysis.getMatchedIndicators());
        incident.setAiRecommendations(analysis.getRecommendations());
        incident.setAiCategoryProbabilities(analysis.getCategoryProbabilities());

        incident.setAiReviewed(false);
        incident.setAiReviewedBy(null);
        incident.setAiReviewedAt(null);

        incident.setUpdatedAt(LocalDateTime.now());

        Incident saved = incidentRepo.save(incident);

        auditLogService.logEvent(
                id,
                updatedBy,
                updatedBy,
                "AI_ANALYSIS_SAVED",
                "AI threat assessment generated for incident: "
                        + incident.getTitle(),
                null
        );

        log.info("AI assessment saved for incident: {}", id);

        return saved;
    }

    // =========================================================
    // VERIFY AI THREAT ASSESSMENT
    // =========================================================

    @Transactional
    public Incident verifyAiAssessment(
            String id,
            String reviewedBy) {

        Incident incident = findById(id);

        if (incident.getAiPredictedCategory() == null
                || incident.getAiPredictedCategory().isBlank()) {

            throw new IllegalStateException(
                    "Generate an AI assessment before verifying it."
            );
        }

        if (incident.isAiReviewed()) {
            return incident;
        }

        incident.setAiReviewed(true);
        incident.setAiReviewedBy(reviewedBy);
        incident.setAiReviewedAt(LocalDateTime.now());
        incident.setUpdatedAt(LocalDateTime.now());

        Incident saved = incidentRepo.save(incident);

        auditLogService.logEvent(
                id,
                reviewedBy,
                reviewedBy,
                "AI_ASSESSMENT_REVIEWED",
                "AI threat assessment verified by " + reviewedBy,
                null
        );

        log.info(
                "AI assessment verified for incident {} by {}",
                id,
                reviewedBy
        );

        return saved;
    }

    // =========================================================
    // GET INCIDENTS
    // =========================================================

    public List<Incident> getAll() {
        return incidentRepo.findAll();
    }

    public List<Incident> getAll(
            String username,
            boolean privileged) {

        return privileged
                ? incidentRepo.findAll()
                : incidentRepo.findByAssignedToOrReportedBy(
                        username,
                        username
                );
    }

    // =========================================================
    // PAGINATED INCIDENT SEARCH AND FILTERS
    // =========================================================

    public Page<Incident> getPage(
            String username,
            boolean privileged,
            int page,
            int size,
            String query,
            String severity,
            String status,
            String category,
            String priority,
            String assignedTo,
            String reportedBy,
            String sortBy,
            String direction) {

        int boundedPage = Math.max(page, 0);
        int boundedSize = Math.min(Math.max(size, 1), 100);

        String sortProperty = switch (
                sortBy == null ? "" : sortBy.trim()
        ) {
            case "updatedAt" -> "updatedAt";
            case "severity" -> "severity";
            case "priority" -> "priority";
            case "status" -> "status";
            case "title" -> "title";
            default -> "createdAt";
        };

        Sort.Direction sortDirection =
                "asc".equalsIgnoreCase(direction)
                        ? Sort.Direction.ASC
                        : Sort.Direction.DESC;

        Sort sort = Sort.by(sortDirection, sortProperty)
                .and(Sort.by(sortDirection, "id"));

        ParsedIncidentSearch parsed = parseIncidentSearch(query);

        // Explicit dropdown filters take priority over search tokens.
        String finalSeverity = normalizeUpperFilter(
                hasText(severity) ? severity : parsed.severity()
        );

        String finalStatus = normalizeUpperFilter(
                hasText(status) ? status : parsed.status()
        );

        String finalCategory = normalizeUpperFilter(
                hasText(category) ? category : parsed.category()
        );

        String finalPriority = normalizeUpperFilter(
                hasText(priority) ? priority : parsed.priority()
        );

        return incidentRepo.findPage(
                username,
                privileged,
                normalizeTextFilter(parsed.text()),
                finalSeverity,
                finalStatus,
                finalCategory,
                finalPriority,
                normalizeTextFilter(assignedTo),
                normalizeTextFilter(reportedBy),

                // Boolean flags prevent PostgreSQL null-type inference errors.
                parsed.minRiskScore() != null,
                parsed.minRiskScore(),

                parsed.createdAfter() != null,
                parsed.createdAfter(),

                parsed.createdBefore() != null,
                parsed.createdBefore(),

                PageRequest.of(
                        boundedPage,
                        boundedSize,
                        sort
                )
        );
    }

    // =========================================================
    // STRUCTURED SEARCH PARSER
    // =========================================================

    private record ParsedIncidentSearch(
            String text,
            String severity,
            String status,
            String category,
            String priority,
            Integer minRiskScore,
            LocalDateTime createdAfter,
            LocalDateTime createdBefore
    ) {}

    private ParsedIncidentSearch parseIncidentSearch(String query) {

        if (query == null || query.isBlank()) {
            return new ParsedIncidentSearch(
                    "",
                    null,
                    null,
                    null,
                    null,
                    null,
                    null,
                    null
            );
        }

        StringBuilder remainingText = new StringBuilder();

        String severity = null;
        String status = null;
        String category = null;
        String priority = null;

        Integer minRiskScore = null;

        LocalDateTime createdAfter = null;
        LocalDateTime createdBefore = null;

        for (String token : query.trim().split("\\s+")) {

            String value = token.toLowerCase(Locale.ROOT);

            if ("today".equals(value)) {

                LocalDate today = LocalDate.now();

                createdAfter = today.atStartOfDay();
                createdBefore = today.plusDays(1).atStartOfDay();

                continue;
            }

            if ("risk:high".equals(value)) {

                minRiskScore = 70;

                continue;
            }

            if (value.startsWith("severity:")
                    && value.length() > "severity:".length()) {

                severity = value.substring("severity:".length());

                continue;
            }

            if (value.startsWith("status:")
                    && value.length() > "status:".length()) {

                status = value.substring("status:".length());

                continue;
            }

            if (value.startsWith("category:")
                    && value.length() > "category:".length()) {

                category = value.substring("category:".length());

                continue;
            }

            if (value.startsWith("priority:")
                    && value.length() > "priority:".length()) {

                priority = value.substring("priority:".length());

                continue;
            }

            if (remainingText.length() > 0) {
                remainingText.append(" ");
            }

            remainingText.append(token);
        }

        return new ParsedIncidentSearch(
                remainingText.toString(),
                severity,
                status,
                category,
                priority,
                minRiskScore,
                createdAfter,
                createdBefore
        );
    }

    private boolean hasText(String value) {
        return value != null && !value.isBlank();
    }

    private String normalizeTextFilter(String value) {

        if (value == null || value.isBlank()) {
            return null;
        }

        return value.trim();
    }

    private String normalizeUpperFilter(String value) {

        String normalized = normalizeTextFilter(value);

        return normalized == null
                ? null
                : normalized.toUpperCase(Locale.ROOT);
    }

    // =========================================================
    // FIND INCIDENT
    // =========================================================

    public Incident findById(String id) {

        return incidentRepo.findById(id)
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Incident",
                                "id",
                                id
                        )
                );
    }

    public Incident findById(
            String id,
            String username,
            boolean privileged) {

        Incident incident = findById(id);

        if (!privileged && !isReadableBy(incident, username)) {
            throw new ResourceNotFoundException(
                    "Incident",
                    "id",
                    id
            );
        }

        return incident;
    }

    public List<Incident> findBySeverity(String severity) {
        return incidentRepo.findBySeverity(severity);
    }

    public List<Incident> findBySeverity(
            String severity,
            String username,
            boolean privileged) {

        return getAll(username, privileged)
                .stream()
                .filter(incident ->
                        severity.equalsIgnoreCase(
                                incident.getSeverity()
                        )
                )
                .toList();
    }

    public List<Incident> findByStatus(String status) {
        return incidentRepo.findByStatus(status);
    }

    public List<Incident> findByStatus(
            String status,
            String username,
            boolean privileged) {

        return getAll(username, privileged)
                .stream()
                .filter(incident ->
                        status.equalsIgnoreCase(
                                incident.getStatus()
                        )
                )
                .toList();
    }

    // =========================================================
    // SEARCH
    // =========================================================

    public List<IncidentSearchDoc> searchIncidents(String query) {
        return searchIncidents(query, null, true);
    }

    public List<IncidentSearchDoc> searchIncidents(
            String query,
            String username,
            boolean privileged) {

        if (privileged && searchRepo != null) {

            try {
                List<IncidentSearchDoc> docs =
                        searchRepo.findByTitleContainingOrDescriptionContaining(
                                query,
                                query
                        );

                if (docs != null && !docs.isEmpty()) {
                    return docs;
                }

            } catch (Exception e) {

                log.warn(
                        "Elasticsearch query failed, falling back to PostgreSQL native search: {}",
                        e.getMessage()
                );
            }
        }

        List<Incident> results =
                incidentRepo.findByTitleContainingIgnoreCaseOrDescriptionContainingIgnoreCase(
                        query,
                        query
                );

        return results.stream()
                .filter(incident ->
                        privileged || isReadableBy(incident, username))
                .map(this::mapToSearchDoc)
                .toList();
    }

    private boolean isReadableBy(
            Incident incident,
            String username) {

        return username != null
                && (
                username.equals(incident.getReportedBy())
                        || username.equals(incident.getAssignedTo())
        );
    }

    // =========================================================
    // STATISTICS
    // =========================================================

    public Map<String, Object> getStats(
            String username,
            boolean privileged) {

        List<Incident> incidents =
                getScopedIncidents(username, privileged);

        long total = incidents.size();
        long open = countByStatus(incidents, "OPEN");
        long investigating = countByStatus(incidents, "INVESTIGATING");
        long waitingEvidence = countByStatus(incidents, "WAITING_EVIDENCE");
        long resolved = countByStatus(incidents, "RESOLVED");
        long closed = countByStatus(incidents, "CLOSED");

        long critical = countBySeverity(incidents, "CRITICAL");
        long high = countBySeverity(incidents, "HIGH");
        long medium = countBySeverity(incidents, "MEDIUM");
        long low = countBySeverity(incidents, "LOW");

        double averageRiskScore = incidents.stream()
                .mapToInt(Incident::getRiskScore)
                .average()
                .orElse(0.0);

        Map<String, Object> stats = new HashMap<>();

        stats.put("total", total);
        stats.put("open", open);
        stats.put("investigating", investigating);
        stats.put("waiting_evidence", waitingEvidence);
        stats.put("resolved", resolved);
        stats.put("closed", closed);

        stats.put("critical", critical);
        stats.put("high", high);
        stats.put("medium", medium);
        stats.put("low", low);

        stats.put("averageRiskScore", averageRiskScore);

        return stats;
    }

    // =========================================================
    // ANALYTICS
    // =========================================================

    public AnalyticsStatsResponse getAnalytics(
            String username,
            boolean privileged) {

        List<Incident> incidents =
                getScopedIncidents(username, privileged);

        Map<String, Long> categoryCounts =
                countByValue(
                        incidents,
                        incident ->
                                valueOrUnspecified(incident.getCategory())
                );

        Map<String, Long> locationCounts =
                countByValue(
                        incidents,
                        incident ->
                                valueOrUnspecified(incident.getLocation())
                );

        long resolvedWithDuration = 0;
        double totalResolutionHours = 0.0;

        long slaEvaluated = 0;
        long slaCompliant = 0;
        long overdueCount = 0;

        LocalDateTime now = LocalDateTime.now();

        for (Incident incident : incidents) {

            if (isResolved(incident)
                    && incident.getCreatedAt() != null
                    && incident.getResolvedAt() != null) {

                totalResolutionHours +=
                        hoursBetween(
                                incident.getCreatedAt(),
                                incident.getResolvedAt()
                        );

                resolvedWithDuration++;
            }

            if (incident.getCreatedAt() != null) {

                LocalDateTime end =
                        incident.getResolvedAt() != null
                                ? incident.getResolvedAt()
                                : now;

                boolean withinSla =
                        hoursBetween(
                                incident.getCreatedAt(),
                                end
                        ) <= slaHours(incident);

                slaEvaluated++;

                if (withinSla) {
                    slaCompliant++;
                } else {
                    overdueCount++;
                }
            }
        }

        Map<String, Object> stats =
                getStats(username, privileged);

        Map.Entry<String, Long> topCategory =
                categoryCounts.entrySet()
                        .stream()
                        .max(
                                Map.Entry.<String, Long>comparingByValue()
                                        .thenComparing(
                                                Map.Entry.comparingByKey(
                                                        Comparator.reverseOrder()
                                                )
                                        )
                        )
                        .orElse(null);

        double complianceRate =
                slaEvaluated == 0
                        ? 0.0
                        : (slaCompliant * 100.0) / slaEvaluated;

        double averageResolutionHours =
                resolvedWithDuration == 0
                        ? 0.0
                        : totalResolutionHours / resolvedWithDuration;

        double topCategoryPercent =
                topCategory == null || incidents.isEmpty()
                        ? 0.0
                        : (topCategory.getValue() * 100.0)
                        / incidents.size();

        return new AnalyticsStatsResponse(
                ((Number) stats.get("total")).longValue(),
                ((Number) stats.get("open")).longValue(),
                ((Number) stats.get("investigating")).longValue(),
                ((Number) stats.get("waiting_evidence")).longValue(),
                ((Number) stats.get("resolved")).longValue(),
                ((Number) stats.get("closed")).longValue(),
                ((Number) stats.get("critical")).longValue(),
                ((Number) stats.get("high")).longValue(),
                ((Number) stats.get("medium")).longValue(),
                ((Number) stats.get("low")).longValue(),
                ((Number) stats.get("averageRiskScore")).doubleValue(),
                averageResolutionHours,
                complianceRate,
                overdueCount,
                topCategory == null
                        ? "NONE"
                        : topCategory.getKey(),
                topCategoryPercent,
                categoryCounts,
                locationCounts
        );
    }

    private List<Incident> getScopedIncidents(
            String username,
            boolean privileged) {

        return privileged
                ? incidentRepo.findAll()
                : incidentRepo.findByAssignedToOrReportedBy(
                        username,
                        username
                );
    }

    private Map<String, Long> countByValue(
            List<Incident> incidents,
            Function<Incident, String> valueExtractor) {

        return incidents.stream()
                .map(valueExtractor)
                .collect(
                        Collectors.groupingBy(
                                Function.identity(),
                                LinkedHashMap::new,
                                Collectors.counting()
                        )
                );
    }

    private String valueOrUnspecified(String value) {

        return value == null || value.isBlank()
                ? "UNSPECIFIED"
                : value;
    }

    private boolean isResolved(Incident incident) {

        return "RESOLVED".equalsIgnoreCase(incident.getStatus())
                || "CLOSED".equalsIgnoreCase(incident.getStatus());
    }

    private double hoursBetween(
            LocalDateTime start,
            LocalDateTime end) {

        return Duration.between(start, end)
                .toSeconds() / 3600.0;
    }

    private double slaHours(Incident incident) {

        String priority = incident.getPriority();

        if (priority == null || priority.isBlank()) {

            priority = switch (
                    incident.getSeverity() == null
                            ? ""
                            : incident.getSeverity().toUpperCase()
            ) {
                case "CRITICAL" -> "P1";
                case "HIGH" -> "P2";
                case "MEDIUM" -> "P3";
                default -> "P4";
            };
        }

        return switch (priority.toUpperCase()) {
            case "P1" -> 4.0;
            case "P2" -> 8.0;
            case "P3" -> 24.0;
            default -> 72.0;
        };
    }

    private long countByStatus(
            List<Incident> incidents,
            String status) {

        return incidents.stream()
                .filter(i -> status.equals(i.getStatus()))
                .count();
    }

    private long countBySeverity(
            List<Incident> incidents,
            String severity) {

        return incidents.stream()
                .filter(i -> severity.equals(i.getSeverity()))
                .count();
    }

    // =========================================================
    // ASSIGN ANALYST
    // =========================================================

    public Incident assignAnalyst(
            String id,
            String analystUsername,
            String analystName,
            String updatedBy) {

        Incident incident = findById(id);

        String prevAnalyst = incident.getAssignedTo();

        incident.setAssignedTo(analystUsername);
        incident.setAssignedToName(analystName);
        incident.setUpdatedAt(LocalDateTime.now());

        Incident saved = incidentRepo.save(incident);

        indexToElasticsearch(saved);

        auditLogService.logEvent(
                id,
                updatedBy,
                updatedBy,
                "ASSIGNED",
                "Incident assigned to "
                        + (analystName != null
                        ? analystName
                        : analystUsername),
                null
        );

        if (analystUsername != null
                && !analystUsername.equals(prevAnalyst)) {

            notificationService.sendNotification(
                    analystUsername,
                    "INCIDENT_ASSIGNED",
                    "Assigned: " + incident.getTitle(),
                    "Incident assigned to you by "
                            + updatedBy
                            + " with severity "
                            + incident.getSeverity(),
                    id
            );
        }

        return saved;
    }

    // =========================================================
    // UPDATE STATUS
    // =========================================================

    public Incident updateStatus(String id, String status) {
        return updateStatus(id, status, "system");
    }

    public Incident updateStatus(
            String id,
            String status,
            String updatedBy) {

        Incident incident = findById(id);

        String oldStatus = incident.getStatus();

        incident.setStatus(status);
        incident.setUpdatedAt(LocalDateTime.now());

        if ("RESOLVED".equals(status)
                || "CLOSED".equals(status)) {

            incident.setResolvedAt(LocalDateTime.now());

        } else {
            incident.setResolvedAt(null);
        }

        Incident saved = incidentRepo.save(incident);

        indexToElasticsearch(saved);

        auditLogService.logEvent(
                id,
                updatedBy,
                updatedBy,
                "STATUS_UPDATED",
                "Status changed from "
                        + oldStatus
                        + " to "
                        + status,
                null
        );

        if (incident.getReportedBy() != null) {

            notificationService.sendNotification(
                    incident.getReportedBy(),
                    "STATUS_UPDATE",
                    "Status Update: " + incident.getTitle(),
                    "Incident status updated to " + status,
                    id
            );
        }

        if (incident.getAssignedTo() != null
                && !incident.getAssignedTo()
                .equals(incident.getReportedBy())) {

            notificationService.sendNotification(
                    incident.getAssignedTo(),
                    "STATUS_UPDATE",
                    "Status Update: " + incident.getTitle(),
                    "Incident status updated to " + status,
                    id
            );
        }

        collaborationPublisher.publishStatusChanged(
                saved,
                oldStatus,
                updatedBy
        );

        return saved;
    }

    // =========================================================
    // RELATED INCIDENTS
    // =========================================================

    public List<Incident> getRelatedIncidents(String incidentId) {

        Incident current = findById(incidentId);

        return findRelatedIncidents(
                current,
                incidentRepo.findAll()
        );
    }

    public List<Incident> getRelatedIncidents(
            String incidentId,
            String username,
            boolean privileged) {

        Incident current =
                findById(
                        incidentId,
                        username,
                        privileged
                );

        return findRelatedIncidents(
                current,
                getAll(username, privileged)
        );
    }

    private List<Incident> findRelatedIncidents(
            Incident current,
            List<Incident> candidates) {

        return candidates.stream()
                .filter(i ->
                        !i.getId().equals(current.getId()))
                .filter(i ->
                        (
                                current.getCategory() != null
                                        && current.getCategory()
                                        .equalsIgnoreCase(i.getCategory())
                        )
                                ||
                                (
                                        current.getSeverity() != null
                                                && current.getSeverity()
                                                .equalsIgnoreCase(i.getSeverity())
                                )
                                ||
                                (
                                        current.getLocation() != null
                                                && current.getLocation()
                                                .equalsIgnoreCase(i.getLocation())
                                )
                )
                .limit(4)
                .toList();
    }

    // =========================================================
    // CHECKLIST
    // =========================================================

    public Incident toggleChecklistItem(
            String incidentId,
            String itemId,
            String username) {

        Incident incident = findById(incidentId);

        List<ChecklistItem> checklist = incident.getChecklist();

        if (checklist == null) {
            checklist = new ArrayList<>();
            incident.setChecklist(checklist);
        }

        boolean found = false;
        boolean nowCompleted = false;

        for (ChecklistItem item : checklist) {

            if (item.getId() != null
                    && item.getId().equals(itemId)) {

                found = true;

                boolean nextState = !item.isCompleted();

                item.setCompleted(nextState);

                item.setCompletedBy(
                        nextState
                                ? (username != null ? username : "analyst")
                                : null
                );

                item.setCompletedAt(
                        nextState
                                ? LocalDateTime.now()
                                : null
                );

                nowCompleted = nextState;

                break;
            }
        }

        if (!found) {
            throw new IllegalArgumentException(
                    "Checklist item not found with ID: " + itemId
            );
        }

        incident.setUpdatedAt(LocalDateTime.now());

        Incident saved = incidentRepo.save(incident);

        auditLogService.logEvent(
                incidentId,
                username,
                username,
                "CHECKLIST_UPDATED",
                (nowCompleted ? "Completed" : "Unchecked")
                        + " checklist item "
                        + itemId
                        + " on incident "
                        + incidentId,
                null
        );

        return saved;
    }

    private List<ChecklistItem> generateDefaultChecklist(
            Incident incident) {

        List<ChecklistItem> items = new ArrayList<>();

        items.add(
                ChecklistItem.builder()
                        .id(UUID.randomUUID().toString())
                        .title("Verify source and scope of threat indicator")
                        .completed(false)
                        .build()
        );

        items.add(
                ChecklistItem.builder()
                        .id(UUID.randomUUID().toString())
                        .title("Isolate affected host, endpoint, or network segment")
                        .completed(false)
                        .build()
        );

        items.add(
                ChecklistItem.builder()
                        .id(UUID.randomUUID().toString())
                        .title("Preserve digital evidence, artifacts, and forensic logs")
                        .completed(false)
                        .build()
        );

        items.add(
                ChecklistItem.builder()
                        .id(UUID.randomUUID().toString())
                        .title("Identify attack vectors and map to MITRE ATT&CK techniques")
                        .completed(false)
                        .build()
        );

        items.add(
                ChecklistItem.builder()
                        .id(UUID.randomUUID().toString())
                        .title("Validate remediation steps and conduct post-incident review")
                        .completed(false)
                        .build()
        );

        return items;
    }

    // =========================================================
    // UPDATE INCIDENT
    // =========================================================

    public Incident updateIncident(String id, Incident updated) {
        return updateIncident(id, updated, "system");
    }

    public Incident updateIncident(
            String id,
            Incident updated,
            String updatedBy) {

        Incident existing = findById(id);

        existing.setTitle(updated.getTitle());
        existing.setDescription(updated.getDescription());
        existing.setLocation(updated.getLocation());
        existing.setSeverity(updated.getSeverity());
        existing.setCategory(updated.getCategory());

        existing.setPriority(
                updated.getPriority() != null
                        ? updated.getPriority()
                        : calculatePriority(updated)
        );

        existing.setAffectedAsset(updated.getAffectedAsset());
        existing.setAssetCriticality(updated.getAssetCriticality());

        existing.setRiskScore(calculateRiskScore(existing));

        existing.setDepartment(updated.getDepartment());
        existing.setTags(updated.getTags());
        existing.setRelatedIncidentIds(updated.getRelatedIncidentIds());
        existing.setWatchers(updated.getWatchers());

        existing.setUpdatedAt(LocalDateTime.now());

        Incident saved = incidentRepo.save(existing);

        indexToElasticsearch(saved);

        auditLogService.logEvent(
                id,
                updatedBy,
                updatedBy,
                "INCIDENT_UPDATED",
                "Incident updated by " + updatedBy,
                null
        );

        return saved;
    }

    // =========================================================
    // DELETE INCIDENT
    // =========================================================

    public void delete(String id, String deletedBy) {

        Incident incident = findById(id);

        auditLogService.logEvent(
                id,
                deletedBy,
                deletedBy,
                "INCIDENT_DELETED",
                "Incident deleted by "
                        + deletedBy
                        + ": "
                        + incident.getTitle(),
                null
        );

        incidentRepo.deleteById(id);

        if (searchRepo != null
                || elasticsearchSyncService != null) {

            try {

                if (elasticsearchSyncService != null) {
                    elasticsearchSyncService.deleteById(id);
                } else {
                    searchRepo.deleteById(id);
                }

            } catch (Exception e) {

                log.warn(
                        "Failed to delete incident {} from Elasticsearch after retries: {}",
                        id,
                        e.getMessage()
                );
            }
        }
    }

    // =========================================================
    // OFFICIAL RISK CALCULATION
    // =========================================================

    /**
     * Defence-oriented official incident risk calculation.
     *
     * Risk is calculated using:
     * 1. Incident severity
     * 2. Cyber incident category
     * 3. Criticality of affected defence asset
     *
     * Maximum score = 100.
     */
    public int calculateRiskScore(Incident incident) {

        int score = 0;

        if (incident.getSeverity() != null) {

            switch (incident.getSeverity().toUpperCase()) {

                case "CRITICAL" -> score += 50;
                case "HIGH" -> score += 35;
                case "MEDIUM" -> score += 20;
                case "LOW" -> score += 10;

                default -> {
                }
            }
        }

        if (incident.getCategory() != null) {

            switch (incident.getCategory().toUpperCase()) {

                case "RANSOMWARE", "DATA_BREACH", "WORKPLACE_VIOLENCE" ->
                        score += 30;

                case "NETWORK_INTRUSION", "UNAUTHORIZED_ACCESS" ->
                        score += 25;

                case "MALWARE", "DENIAL_OF_SERVICE", "INSIDER_THREAT", "THREAT" ->
                        score += 20;

                case "PHISHING", "SUSPICIOUS_ACTIVITY" ->
                        score += 15;

                case "OTHER" ->
                        score += 10;

                default -> {
                }
            }
        }

        if (incident.getAssetCriticality() != null) {

            switch (incident.getAssetCriticality().toUpperCase()) {

                case "CRITICAL" -> score += 20;
                case "HIGH" -> score += 15;
                case "MEDIUM" -> score += 10;
                case "LOW" -> score += 5;

                default -> {
                }
            }
        }

        return Math.min(score, 100);
    }

    public String calculatePriority(Incident incident) {

        String severity =
                incident.getSeverity() != null
                        ? incident.getSeverity().toUpperCase()
                        : "LOW";

        int risk = incident.getRiskScore();

        if ("CRITICAL".equals(severity) || risk >= 70) {
            return "P1";
        } else if ("HIGH".equals(severity) || risk >= 50) {
            return "P2";
        } else if ("MEDIUM".equals(severity) || risk >= 30) {
            return "P3";
        } else {
            return "P4";
        }
    }

    // =========================================================
    // ELASTICSEARCH
    // =========================================================

    private void indexToElasticsearch(Incident incident) {

        if (searchRepo != null) {

            try {

                IncidentSearchDoc doc = mapToSearchDoc(incident);

                searchRepo.save(doc);

            } catch (Exception e) {

                log.warn(
                        "Failed to index incident {} to Elasticsearch: {}",
                        incident.getId(),
                        e.getMessage()
                );
            }
        }
    }

    private IncidentSearchDoc mapToSearchDoc(Incident i) {

        IncidentSearchDoc doc = new IncidentSearchDoc();

        doc.setId(i.getId());
        doc.setTitle(i.getTitle());
        doc.setDescription(i.getDescription());
        doc.setSeverity(i.getSeverity());
        doc.setCategory(i.getCategory());
        doc.setStatus(i.getStatus());
        doc.setCreatedAt(i.getCreatedAt());

        return doc;
    }
}
