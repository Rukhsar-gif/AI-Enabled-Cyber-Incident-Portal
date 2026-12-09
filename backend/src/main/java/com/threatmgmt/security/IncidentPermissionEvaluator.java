
package com.threatmgmt.security;

import com.threatmgmt.model.Incident;
import com.threatmgmt.repository.IncidentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.PermissionEvaluator;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

import java.io.Serializable;
import java.util.Optional;

@Component
@RequiredArgsConstructor
public class IncidentPermissionEvaluator implements PermissionEvaluator {

    private final IncidentRepository incidentRepository;

    @Override
    public boolean hasPermission(
            Authentication authentication,
            Object targetDomainObject,
            Object permission
    ) {

        if (authentication == null || !authentication.isAuthenticated()) {
            return false;
        }

        if (!(targetDomainObject instanceof Incident incident)) {
            return false;
        }

        return checkPermission(authentication, incident, permission);
    }

    @Override
    public boolean hasPermission(
            Authentication authentication,
            Serializable targetId,
            String targetType,
            Object permission
    ) {

        if (authentication == null || !authentication.isAuthenticated()) {
            return false;
        }

        if (targetId == null || targetType == null) {
            return false;
        }

        // This evaluator currently handles incident permissions.
        if (!"incident".equalsIgnoreCase(targetType)) {
            return false;
        }

        Optional<Incident> incidentOptional =
                incidentRepository.findById(targetId.toString());

        if (incidentOptional.isEmpty()) {
            return false;
        }

        return checkPermission(
                authentication,
                incidentOptional.get(),
                permission
        );
    }

    private boolean checkPermission(
            Authentication authentication,
            Incident incident,
            Object permission
    ) {

        String username = authentication.getName();

        String permissionName = permission == null
                ? ""
                : permission.toString().toLowerCase();

        // Administrators can access all incidents.
        if (hasAdministratorRole(authentication)) {
            return true;
        }

        String reportedBy = incident.getReportedBy();
        String assignedTo = incident.getAssignedTo();

        boolean isReporter =
                reportedBy != null
                        && username.equalsIgnoreCase(reportedBy);

        boolean isAssignedAnalyst =
                assignedTo != null
                        && username.equalsIgnoreCase(assignedTo);

        // Read: reporter or assigned analyst.
        if ("read".equals(permissionName)) {
            return isReporter || isAssignedAnalyst;
        }

        // Write: reporter or assigned analyst.
        if ("write".equals(permissionName)) {
            return isReporter || isAssignedAnalyst;
        }

        // Status updates: assigned analyst only.
        if ("status_update".equals(permissionName)) {
            return isAssignedAnalyst;
        }

        // Unknown permissions are denied.
        return false;
    }

    private boolean hasAdministratorRole(
            Authentication authentication
    ) {

        return authentication.getAuthorities()
                .stream()
                .anyMatch(authority -> {

                    String role = authority.getAuthority();

                    return "ROLE_ADMIN".equals(role)
                            || "ROLE_SUPER_ADMIN".equals(role);
                });
    }
}
