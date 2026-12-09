package com.threatmgmt.bootstrap;

import com.threatmgmt.model.Incident;
import com.threatmgmt.repository.IncidentRepository;
import com.threatmgmt.service.IncidentService;
import com.threatmgmt.service.UserService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Start-up data bootstrap.
 *
 * 1. Bootstrap admin: if app.bootstrap-admin.username and .password are set,
 *    that administrator account is created (once). This is the only way to get
 *    the first admin, because public registration only creates USER accounts.
 *
 * 2. Demo data: if app.seed.enabled=true, demo accounts (admin, analysts, users)
 *    and a set of realistic sample incidents are created when the incidents
 *    table is empty. Sample incidents go through the normal AI analysis so the
 *    AI classification, risk score and recommendations are populated.
 *
 * Demo data is OFF by default. Never enable it on a public deployment, because
 * the demo accounts share a well-known password.
 */
@Component
@RequiredArgsConstructor
@Slf4j
public class DataSeeder implements ApplicationRunner {

    private final UserService userService;
    private final IncidentService incidentService;
    private final IncidentRepository incidentRepository;
    private final PlatformTransactionManager transactionManager;

    @Value("${app.seed.enabled:false}")
    private boolean seedEnabled;

    @Value("${app.seed.demo-password:Demo@12345}")
    private String demoPassword;

    @Value("${app.bootstrap-admin.username:}")
    private String bootstrapAdminUsername;

    @Value("${app.bootstrap-admin.password:}")
    private String bootstrapAdminPassword;

    @Value("${app.bootstrap-admin.email:}")
    private String bootstrapAdminEmail;

    @Override
    public void run(ApplicationArguments args) {
        try {
            createBootstrapAdmin();

            if (seedEnabled) {
                seedDemoData();
            }
        } catch (Exception e) {
            // Never stop the application from starting because of seed data.
            log.error("Data bootstrap failed: {}", e.getMessage(), e);
        }
    }

    private void createBootstrapAdmin() {
        if (bootstrapAdminUsername.isBlank() || bootstrapAdminPassword.isBlank()) {
            return;
        }

        userService.createAccountWithRole(
                bootstrapAdminUsername.trim(),
                bootstrapAdminPassword,
                bootstrapAdminEmail.isBlank() ? null : bootstrapAdminEmail.trim(),
                "System Administrator",
                "ADMIN");

        log.info("Bootstrap administrator account ensured: {}", bootstrapAdminUsername);
    }

    private void seedDemoData() {
        userService.createAccountWithRole("admin", demoPassword, "admin@threatguard.local", "Demo Administrator", "ADMIN");
        userService.createAccountWithRole("analyst1", demoPassword, "analyst1@threatguard.local", "Aarav Sharma (Analyst)", "ANALYST");
        userService.createAccountWithRole("analyst2", demoPassword, "analyst2@threatguard.local", "Meera Nair (Analyst)", "ANALYST");
        userService.createAccountWithRole("user1", demoPassword, "user1@threatguard.local", "Rohan Verma", "USER");
        userService.createAccountWithRole("user2", demoPassword, "user2@threatguard.local", "Priya Singh", "USER");

        if (incidentRepository.count() > 0) {
            log.info("Incidents already exist; skipping demo incident seeding.");
            return;
        }

        List<Sample> samples = List.of(
            new Sample("Ransomware note found on logistics file server",
                "Several shared drives on the logistics file server show files renamed with a .locked extension. "
                    + "A ransom note demanding a bitcoin payment was left in every folder and shadow copies were deleted using vssadmin.",
                "Logistics Wing, Server Room 2", "CRITICAL", "RANSOMWARE", "Logistics file server", "CRITICAL",
                "user1", "analyst1", "INVESTIGATING", 2),
            new Sample("Spear-phishing email impersonating the commanding officer",
                "Three officers received a spoofed email asking them to verify your account through a lookalike domain. "
                    + "One officer clicked the link and entered credentials before reporting it. Credential harvesting is suspected.",
                "Headquarters, Admin Block", "HIGH", "PHISHING", "Corporate email", "HIGH",
                "user2", "analyst2", "WAITING_EVIDENCE", 4),
            new Sample("Brute force attempts against the VPN gateway",
                "The firewall logged more than 4,000 failed SSH and RDP login attempts from an unknown external IP 203.0.113.45 "
                    + "within 20 minutes, followed by a port scan of the perimeter. No successful login has been confirmed.",
                "Network Operations Centre", "HIGH", "NETWORK_INTRUSION", "VPN gateway", "HIGH",
                "user1", "analyst1", "OPEN", 1),
            new Sample("Unauthorized download of classified planning documents",
                "An access review shows a contractor account downloaded a large set of confidential documents outside "
                    + "working hours and copied them to a personal USB drive. This may be an insider threat and data exfiltration.",
                "Planning Directorate", "CRITICAL", "INSIDER_THREAT", "Document management system", "CRITICAL",
                "user2", "analyst2", "INVESTIGATING", 6),
            new Sample("Keylogger detected on training-lab workstation",
                "Endpoint protection flagged a keylogger and a backdoor beaconing to a command and control server "
                    + "from a workstation in the training lab. The machine has been isolated from the network.",
                "Training Lab 3", "MEDIUM", "MALWARE", "Training lab workstation", "MEDIUM",
                "user1", "analyst2", "RESOLVED", 12),
            new Sample("Public website unavailable due to traffic flood",
                "The recruitment website became unreachable after a sudden syn flood from many addresses. "
                    + "Response times increased until the hosting provider enabled rate limiting. This looks like a denial of service attack.",
                "Public web hosting", "MEDIUM", "DENIAL_OF_SERVICE", "Recruitment website", "MEDIUM",
                "user2", "analyst1", "RESOLVED", 20),
            new Sample("Unknown person tried to use a colleague's badge login",
                "A terminal in the records room showed repeated login attempts with another officer's credentials. "
                    + "The officer was on leave. Possible unauthorized access using stolen credentials.",
                "Records Room", "MEDIUM", "UNAUTHORIZED_ACCESS", "Records terminal", "MEDIUM",
                "user1", null, "OPEN", 0),
            new Sample("Unusual outbound traffic from the finance subnet at night",
                "Monitoring shows unusual outbound traffic from the finance subnet around 02:00 every night this week. "
                    + "Nothing has been confirmed, but the behaviour is suspicious and should be reviewed.",
                "Finance Subnet", "LOW", "SUSPICIOUS_ACTIVITY", "Finance subnet", "LOW",
                "user2", "analyst1", "CLOSED", 30),
            new Sample("Personal data of recruits exposed in a shared folder",
                "A shared folder containing recruit PII exposed to all staff was found during an audit. "
                    + "Sensitive data such as ID numbers and addresses could be viewed without authorization. A data breach is possible.",
                "Personnel Office", "HIGH", "DATA_BREACH", "Personnel shared drive", "HIGH",
                "user1", "analyst2", "INVESTIGATING", 3),
            new Sample("Lost laptop with encrypted drive reported",
                "A field officer reports that a laptop was lost during travel. The drive is fully encrypted and no "
                    + "data is believed to be at risk, but the loss needs to be recorded and the device disabled.",
                "Field Office", "LOW", "OTHER", "Field laptop", "LOW",
                "user2", null, "OPEN", 1)
        );

        TransactionTemplate tx = new TransactionTemplate(transactionManager);

        for (Sample sample : samples) {
            Incident created = incidentService.createIncident(Incident.builder()
                    .title(sample.title())
                    .description(sample.description())
                    .location(sample.location())
                    .severity(sample.severity())
                    .category(sample.category())
                    .affectedAsset(sample.asset())
                    .assetCriticality(sample.criticality())
                    .reportedBy(sample.reporter())
                    .build());

            // Back-date the sample and move it to its demo workflow state.
            String id = created.getId();
            tx.executeWithoutResult(status -> {
                Incident incident = incidentRepository.findById(id).orElseThrow();
                LocalDateTime createdAt = LocalDateTime.now().minusDays(sample.daysAgo()).minusHours(2);

                incident.setCreatedAt(createdAt);
                incident.setStatus(sample.status());

                if (sample.analyst() != null) {
                    incident.setAssignedTo(sample.analyst());
                    incident.setAssignedToName(sample.analyst().equals("analyst1")
                            ? "Aarav Sharma (Analyst)" : "Meera Nair (Analyst)");
                }

                if ("RESOLVED".equals(sample.status()) || "CLOSED".equals(sample.status())) {
                    incident.setResolvedAt(createdAt.plusHours(10));
                    incident.setAiReviewed(true);
                    incident.setAiReviewedBy(sample.analyst());
                    incident.setAiReviewedAt(createdAt.plusHours(3));
                }

                incidentRepository.save(incident);
            });
        }

        log.info("Seeded {} demo incidents and demo accounts "
                + "(admin, analyst1, analyst2, user1, user2).", samples.size());
    }

    private record Sample(
            String title,
            String description,
            String location,
            String severity,
            String category,
            String asset,
            String criticality,
            String reporter,
            String analyst,
            String status,
            int daysAgo
    ) {}
}
