package com.threatmgmt.service;

import com.threatmgmt.dto.IncidentCollaborationEvent;
import com.threatmgmt.model.Incident;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
@Slf4j
public class IncidentCollaborationPublisher {

    private final SimpMessagingTemplate messagingTemplate;

    public void publishStatusChanged(
            Incident incident,
            String previousStatus,
            String updatedBy
    ) {

        if (incident == null || incident.getId() == null) {
            log.warn("Cannot publish incident update: incident or ID is null");
            return;
        }

        IncidentCollaborationEvent event = new IncidentCollaborationEvent(
                "STATUS_CHANGED",
                incident.getId().toString(),
                incident.getTitle(),
                previousStatus,
                incident.getStatus() != null
                        ? incident.getStatus().toString()
                        : null,
                updatedBy,
                LocalDateTime.now()
        );

        publish(event);
    }

    public void publishCommentAdded(
            String incidentId,
            String updatedBy
    ) {

        if (incidentId == null || incidentId.isBlank()) {
            log.warn("Cannot publish comment event: incident ID is missing");
            return;
        }

        IncidentCollaborationEvent event = new IncidentCollaborationEvent(
                "COMMENT_ADDED",
                incidentId,
                null,
                null,
                null,
                updatedBy,
                LocalDateTime.now()
        );

        publish(event);
    }

    private void publish(IncidentCollaborationEvent event) {

        String destination = "/topic/incidents/" + event.incidentId();

        messagingTemplate.convertAndSend(destination, event);

        log.debug(
                "Published {} event for incident {}",
                event.eventType(),
                event.incidentId()
        );
    }
}