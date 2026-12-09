
package com.threatmgmt.service;

import com.threatmgmt.dto.ThreatAnalysisRequest;
import com.threatmgmt.dto.ThreatAnalysisResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
@Slf4j
public class ThreatAnalysisService {

    private static final Pattern IP_PATTERN =
            Pattern.compile("\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b");

    private static final Pattern CVE_PATTERN =
            Pattern.compile("(?i)\\bcve-\\d{4}-\\d{4,7}\\b");

    private static final Pattern URL_PATTERN =
            Pattern.compile("(?i)https?://[^\\s]+");

    private static final Pattern NEGATION_BEFORE_PATTERN =
            Pattern.compile(
                    "(?i)\\b(?:no|not|never|without|unconfirmed|" +
                    "unlikely|absence of)\\b(?:\\s+[\\w'-]+){0,5}\\s*$"
            );

    private static final Pattern NEGATION_AFTER_PATTERN =
            Pattern.compile(
                    "(?i)^\\s*(?:(?:was|were|is|are|has|have|had|" +
                    "been|could|can|may|might)\\s+){0,3}" +
                    "(?:not|never|unconfirmed)\\b"
            );

    // Category keyword dictionaries with weights.
    private static final Map<String, Map<String, Integer>>
            CATEGORY_KEYWORDS = new LinkedHashMap<>();

    static {

        // RANSOMWARE
        Map<String, Integer> ransomware = new LinkedHashMap<>();

        ransomware.put("ransomware", 10);
        ransomware.put("ransom", 8);
        ransomware.put("encrypted", 7);
        ransomware.put("decryptor", 9);
        ransomware.put(".locked", 9);
        ransomware.put(".crypto", 9);
        ransomware.put("bitcoin demand", 9);
        ransomware.put("ransom note", 9);
        ransomware.put("shadow copy", 8);
        ransomware.put("vssadmin", 9);
        ransomware.put("lockbit", 10);
        ransomware.put("blackcat", 10);
        ransomware.put("extortion", 7);
        ransomware.put("files locked", 8);

        CATEGORY_KEYWORDS.put("RANSOMWARE", ransomware);

        // DATA BREACH
        Map<String, Integer> dataBreach = new LinkedHashMap<>();

        dataBreach.put("data breach", 10);
        dataBreach.put("data exfiltration", 10);
        dataBreach.put("exfiltrate", 8);
        dataBreach.put("exfiltrated", 9);
        dataBreach.put("classified leaked", 10);
        dataBreach.put("leak", 6);
        dataBreach.put("sensitive data", 7);
        dataBreach.put("intel dump", 9);
        dataBreach.put("unauthorized download", 8);
        dataBreach.put("database dump", 9);
        dataBreach.put("pii exposed", 8);
        dataBreach.put("confidential document", 8);
        dataBreach.put("dark web", 8);
        dataBreach.put("classified records", 9);

        CATEGORY_KEYWORDS.put("DATA_BREACH", dataBreach);

        // PHISHING
        Map<String, Integer> phishing = new LinkedHashMap<>();

        phishing.put("phishing", 10);
        phishing.put("phish", 8);
        phishing.put("spearphishing", 10);
        phishing.put("spear-phishing", 10);
        phishing.put("credential harvesting", 9);
        phishing.put("spoofed email", 9);
        phishing.put("fake domain", 8);
        phishing.put("urgent payment", 7);
        phishing.put("verify your account", 8);
        phishing.put("reset password link", 7);
        phishing.put("invoice attachment", 7);
        phishing.put("lookalike domain", 8);
        phishing.put("ceo fraud", 9);
        phishing.put("suspicious sender", 6);
        phishing.put("unsolicited link", 6);
        phishing.put("mail spoofing", 8);

        CATEGORY_KEYWORDS.put("PHISHING", phishing);

        // NETWORK INTRUSION
        Map<String, Integer> intrusion = new LinkedHashMap<>();

        intrusion.put("network intrusion", 10);
        intrusion.put("port scan", 8);
        intrusion.put("nmap", 7);
        intrusion.put("syn flood", 7);
        intrusion.put("brute force", 8);
        intrusion.put("ssh attack", 8);
        intrusion.put("rdp attack", 8);
        intrusion.put("firewall breach", 9);
        intrusion.put("lateral movement", 9);
        intrusion.put("perimeter breach", 9);
        intrusion.put("psexec", 8);
        intrusion.put("unauthorized ip", 7);
        intrusion.put("smb exploit", 9);
        intrusion.put("eternalblue", 10);

        CATEGORY_KEYWORDS.put("NETWORK_INTRUSION", intrusion);

        // MALWARE
        Map<String, Integer> malware = new LinkedHashMap<>();

        malware.put("malware", 10);
        malware.put("trojan", 9);
        malware.put("worm", 8);
        malware.put("spyware", 8);
        malware.put("keylogger", 9);
        malware.put("backdoor", 9);
        malware.put("rootkit", 9);
        malware.put("malicious payload", 8);
        malware.put("c2", 8);
        malware.put("command and control", 9);
        malware.put("beacon", 8);
        malware.put("dropper", 8);
        malware.put("powershell -enc", 9);
        malware.put("mimikatz", 10);
        malware.put("dll hijack", 8);
        malware.put("virus", 6);
        malware.put("executable detected", 7);

        CATEGORY_KEYWORDS.put("MALWARE", malware);

        // UNAUTHORIZED ACCESS
        Map<String, Integer> unauth = new LinkedHashMap<>();

        unauth.put("unauthorized access", 10);
        unauth.put("privilege escalation", 10);
        unauth.put("privesc", 9);
        unauth.put("sudo bypass", 9);
        unauth.put("stolen credentials", 9);
        unauth.put("session hijacking", 9);
        unauth.put("admin account compromised", 10);
        unauth.put("root access", 8);
        unauth.put("mfa bypass", 9);
        unauth.put("invalid login spike", 7);
        unauth.put("unauthorized login", 8);
        unauth.put("multiple failed authentication attempts", 10);
        unauth.put("repeated failed login attempts", 10);
        unauth.put("failed authentication attempts", 9);
        unauth.put("failed login attempts", 9);
        unauth.put("suspicious login", 8);
        unauth.put("authentication failures", 8);
        unauth.put("account lockout", 7);
        unauth.put("login attempts", 6);

        CATEGORY_KEYWORDS.put("UNAUTHORIZED_ACCESS", unauth);

        // INSIDER THREAT
        Map<String, Integer> insider = new LinkedHashMap<>();

        insider.put("insider threat", 10);
        insider.put("removable media", 8);
        insider.put("usb drive", 7);
        insider.put("unauthorized export", 9);
        insider.put("after-hours access", 7);
        insider.put("security clearance violation", 10);
        insider.put("disgruntled employee", 8);
        insider.put("sabotage", 9);
        insider.put("badge cloning", 8);
        insider.put("unauthorized document download", 8);

        CATEGORY_KEYWORDS.put("INSIDER_THREAT", insider);

        // DENIAL OF SERVICE
        Map<String, Integer> dos = new LinkedHashMap<>();

        dos.put("denial of service", 10);
        dos.put("ddos", 10);
        dos.put("traffic spike", 7);
        dos.put("bandwidth exhaustion", 9);
        dos.put("service unreachable", 8);
        dos.put("system outage", 8);
        dos.put("udp flood", 8);
        dos.put("http flood", 8);
        dos.put("slowloris", 9);
        dos.put("resource exhaustion", 8);
        dos.put("503 server unavailable", 7);

        CATEGORY_KEYWORDS.put("DENIAL_OF_SERVICE", dos);

        // SUSPICIOUS ACTIVITY
        Map<String, Integer> suspicious = new LinkedHashMap<>();

        suspicious.put("suspicious activity", 10);
        suspicious.put("anomaly", 8);
        suspicious.put("abnormal behavior", 8);
        suspicious.put("integrity failure", 8);
        suspicious.put("signature mismatch", 8);
        suspicious.put("tampering", 8);
        suspicious.put("unrecognized certificate", 7);
        suspicious.put("unexpected service", 7);
        suspicious.put("weird behavior", 5);

        CATEGORY_KEYWORDS.put("SUSPICIOUS_ACTIVITY", suspicious);
    }

    // ANALYZE REQUEST
    public ThreatAnalysisResponse analyze(ThreatAnalysisRequest request) {

        String fullText = buildFullText(request);

        return performAnalysis(
                fullText,
                request.getCurrentCategory(),
                request.getCurrentSeverity(),
                request.getAffectedAsset()
        );
    }

    // ANALYZE RAW TEXT
    public ThreatAnalysisResponse analyzeText(String text) {

        return performAnalysis(text, null, null, null);
    }

    // BUILD FULL INCIDENT TEXT
    private String buildFullText(ThreatAnalysisRequest request) {

        StringBuilder sb = new StringBuilder();

        if (request.getTitle() != null && !request.getTitle().isBlank()) {
            sb.append(request.getTitle()).append(". ");
        }

        if (request.getText() != null && !request.getText().isBlank()) {
            sb.append(request.getText()).append(" ");
        }

        if (request.getAffectedAsset() != null
                && !request.getAffectedAsset().isBlank()) {
            sb.append("Target asset: ")
                    .append(request.getAffectedAsset())
                    .append(". ");
        }

        return sb.toString();
    }

    // MAIN ANALYSIS METHOD
    private ThreatAnalysisResponse performAnalysis(
            String text,
            String fallbackCategory,
            String fallbackSeverity,
            String affectedAsset) {

        if (text == null) {
            text = "";
        }

        String lower = text.toLowerCase(Locale.ENGLISH);

        // 1. DETECT INDICATORS OF COMPROMISE
        List<String> matchedIndicators = new ArrayList<>();

        Matcher ipMatcher = IP_PATTERN.matcher(text);

        while (ipMatcher.find()) {
            matchedIndicators.add("IP: " + ipMatcher.group());
        }

        Matcher cveMatcher = CVE_PATTERN.matcher(text);

        while (cveMatcher.find()) {
            matchedIndicators.add(cveMatcher.group().toUpperCase());
        }

        Matcher urlMatcher = URL_PATTERN.matcher(text);

        if (urlMatcher.find()) {
            matchedIndicators.add("URL Indicator Detected");
        }

        // 2. SCORE CATEGORIES
        Map<String, Integer> categoryScores = new LinkedHashMap<>();

        Map<String, List<String>> categoryMatchedKeywords =
                new HashMap<>();

        for (Map.Entry<String, Map<String, Integer>> entry
                : CATEGORY_KEYWORDS.entrySet()) {

            String category = entry.getKey();

            Map<String, Integer> keywords = entry.getValue();

            int score = 0;

            List<String> matched = new ArrayList<>();

            for (Map.Entry<String, Integer> kw : keywords.entrySet()) {

                String phrase = kw.getKey();

                if (containsNonNegatedPhrase(lower, phrase)) {

                    score += kw.getValue();

                    matched.add(phrase);
                }
            }

            categoryScores.put(category, score);

            categoryMatchedKeywords.put(category, matched);
        }

        // 3. FIND BEST CATEGORY
        String topCategory = "SUSPICIOUS_ACTIVITY";

        int maxScore = 0;

        int totalScore = 0;

        for (Map.Entry<String, Integer> entry
                : categoryScores.entrySet()) {

            totalScore += entry.getValue();

            if (entry.getValue() > maxScore) {

                maxScore = entry.getValue();

                topCategory = entry.getKey();
            }
        }

        // ADD MATCHED CATEGORY KEYWORDS TO INDICATORS
        if (maxScore > 0
                && categoryMatchedKeywords.containsKey(topCategory)) {

            matchedIndicators.addAll(
                    categoryMatchedKeywords.get(topCategory)
            );
        }

        // FALLBACK CATEGORY
        if (maxScore == 0) {

            if (fallbackCategory != null
                    && !fallbackCategory.isBlank()
                    && !"OTHER".equalsIgnoreCase(fallbackCategory)) {

                topCategory = fallbackCategory.toUpperCase(Locale.ENGLISH);

            } else {

                topCategory = "OTHER";
            }
        }

        // 4. COMPUTE CONFIDENCE SCORE
        double confidence;

        if (maxScore >= 20) {

            confidence = Math.min(0.96, 0.85 + (maxScore / 200.0));

        } else if (maxScore >= 10) {

            confidence = Math.min(0.85, 0.70 + (maxScore / 100.0));

        } else if (maxScore > 0) {

            confidence = 0.60 + (maxScore / 50.0);

        } else {

            confidence = 0.40;
        }

        confidence = Math.round(confidence * 100.0) / 100.0;

        // 5. COMPUTE CATEGORY PROBABILITIES
        Map<String, Double> categoryProbabilities =
                new LinkedHashMap<>();

        if (totalScore > 0) {

            for (Map.Entry<String, Integer> entry
                    : categoryScores.entrySet()) {

                double prob = (double) entry.getValue() / totalScore;

                if (prob > 0.05) {

                    categoryProbabilities.put(
                            entry.getKey(),
                            Math.round(prob * 100.0) / 100.0
                    );
                }
            }
        }

        if (categoryProbabilities.isEmpty()) {

            categoryProbabilities.put(topCategory, confidence);
        }

        // 6. DETERMINE PREDICTED SEVERITY
        String predictedSeverity = determineSeverity(
                lower,
                topCategory,
                affectedAsset,
                fallbackSeverity
        );

        // 7. CALCULATE SUGGESTED RISK SCORE
        int suggestedRiskScore = calculateSuggestedRisk(
                topCategory,
                predictedSeverity,
                affectedAsset
        );

        // 8. DETERMINE PRIORITY
        String suggestedPriority = determinePriority(
                predictedSeverity,
                suggestedRiskScore
        );

        // 9. GENERATE RECOMMENDATIONS
        List<String> recommendations = generateRecommendations(
                topCategory,
                predictedSeverity
        );

        // 10. GENERATE EXPLANATION
        String explanation = generateExplanation(
                topCategory,
                confidence,
                predictedSeverity,
                matchedIndicators
        );

        return ThreatAnalysisResponse.builder()
                .predictedCategory(topCategory)
                .confidenceScore(confidence)
                .predictedSeverity(predictedSeverity)
                .suggestedRiskScore(suggestedRiskScore)
                .suggestedPriority(suggestedPriority)
                .matchedIndicators(matchedIndicators)
                .explanation(explanation)
                .recommendations(recommendations)
                .categoryProbabilities(categoryProbabilities)
                .build();
    }

    /*
     * IMPROVED KEYWORD MATCHING AND NEGATION HANDLING
     *
     * Matches complete words and phrases rather than partial words.
     * Checks every occurrence and accepts a positive occurrence
     * even if an earlier occurrence was negated.
     */
    private boolean containsNonNegatedPhrase(
            String text,
            String phrase) {

        if (text == null || phrase == null
                || text.isBlank() || phrase.isBlank()) {
            return false;
        }

        String regex =
                "(?<![\\p{L}\\p{N}_])"
                + Pattern.quote(phrase)
                + "(?![\\p{L}\\p{N}_])";

        Pattern phrasePattern = Pattern.compile(
                regex,
                Pattern.CASE_INSENSITIVE
        );

        Matcher matcher = phrasePattern.matcher(text);

        while (matcher.find()) {

            int index = matcher.start();

            // Find the beginning of the current sentence.
            int sentenceStart = Math.max(
                    Math.max(
                            Math.max(
                                    text.lastIndexOf('.', index),
                                    text.lastIndexOf('!', index)
                            ),
                            text.lastIndexOf('?', index)
                    ),
                    Math.max(
                            text.lastIndexOf(';', index),
                            text.lastIndexOf('\n', index)
                    )
            ) + 1;

            /*
             * Safety fix:
             * A punctuation mark at the exact match position can
             * make sentenceStart greater than index.
             * Clamp the value before using it in substring().
             */
            int safeSentenceStart = Math.min(sentenceStart, index);

            // Examine at most the previous 100 characters.
            int windowStart = Math.max(
                    safeSentenceStart,
                    Math.max(0, index - 100)
            );

            String prefix = text.substring(windowStart, index).trim();

            String[] words = prefix.isEmpty()
                    ? new String[0]
                    : prefix.split("\\s+");

            if (words.length > 7) {

                prefix = String.join(
                        " ",
                        Arrays.copyOfRange(
                                words,
                                words.length - 7,
                                words.length
                        )
                );
            }

            // Examine the text immediately after the phrase.
            int suffixEnd = Math.min(
                    text.length(),
                    matcher.end() + 60
            );

            String suffix = text.substring(matcher.end(), suffixEnd);

            boolean negatedBefore =
                    NEGATION_BEFORE_PATTERN.matcher(prefix).find();

            boolean negatedAfter =
                    NEGATION_AFTER_PATTERN.matcher(suffix).find();

            if (!negatedBefore && !negatedAfter) {
                return true;
            }
        }

        return false;
    }

    // DETERMINE SEVERITY
    private String determineSeverity(
            String lowerText,
            String category,
            String affectedAsset,
            String fallbackSeverity) {

        // Critical keywords
        boolean isCritical =
                lowerText.contains("critical")
                || lowerText.contains("classified")
                || lowerText.contains("top secret")
                || lowerText.contains("radar")
                || lowerText.contains("command network")
                || lowerText.contains("weapons")
                || lowerText.contains("complete shutdown")
                || lowerText.contains("exfiltrated")
                || (affectedAsset != null
                    && affectedAsset.toLowerCase(Locale.ENGLISH)
                    .contains("defence central"));

        if (isCritical) {
            return "CRITICAL";
        }

        // High severity
        boolean isHigh =
                "RANSOMWARE".equals(category)
                || "DATA_BREACH".equals(category)
                || "NETWORK_INTRUSION".equals(category)
                || lowerText.contains("high")
                || lowerText.contains("root")
                || lowerText.contains("domain controller")
                || lowerText.contains("active directory")
                || lowerText.contains("backdoor")
                || lowerText.contains("c2");

        if (isHigh) {
            return "HIGH";
        }

        // Medium severity
        boolean isMedium =
                "MALWARE".equals(category)
                || "UNAUTHORIZED_ACCESS".equals(category)
                || "PHISHING".equals(category)
                || lowerText.contains("medium")
                || lowerText.contains("compromise")
                || lowerText.contains("port scan");

        if (isMedium) {
            return "MEDIUM";
        }

        if (fallbackSeverity != null
                && !fallbackSeverity.isBlank()) {

            return fallbackSeverity.toUpperCase(Locale.ENGLISH);
        }

        return "LOW";
    }

    // CALCULATE SUGGESTED RISK SCORE
    private int calculateSuggestedRisk(
            String category,
            String severity,
            String affectedAsset) {

        int score = 0;

        // Severity weight
        switch (severity.toUpperCase(Locale.ENGLISH)) {

            case "CRITICAL" -> score += 50;

            case "HIGH" -> score += 35;

            case "MEDIUM" -> score += 20;

            default -> score += 10;
        }

        // Category weight
        switch (category.toUpperCase(Locale.ENGLISH)) {

            case "RANSOMWARE", "DATA_BREACH" -> score += 30;

            case "NETWORK_INTRUSION", "UNAUTHORIZED_ACCESS" ->
                    score += 25;

            case "MALWARE", "DENIAL_OF_SERVICE", "INSIDER_THREAT" ->
                    score += 20;

            case "PHISHING", "SUSPICIOUS_ACTIVITY" ->
                    score += 15;

            default -> score += 10;
        }

        // Asset criticality bonus
        if (affectedAsset != null && !affectedAsset.isBlank()) {

            String lower = affectedAsset.toLowerCase(Locale.ENGLISH);

            if (lower.contains("classified")
                    || lower.contains("command")
                    || lower.contains("server")
                    || lower.contains("hq")) {

                score += 20;

            } else {

                score += 10;
            }
        }

        return Math.min(100, Math.max(10, score));
    }

    // DETERMINE PRIORITY
    private String determinePriority(
            String severity,
            int riskScore) {

        if ("CRITICAL".equalsIgnoreCase(severity)
                || riskScore >= 75) {

            return "P1";
        }

        if ("HIGH".equalsIgnoreCase(severity)
                || riskScore >= 55) {

            return "P2";
        }

        if ("MEDIUM".equalsIgnoreCase(severity)
                || riskScore >= 35) {

            return "P3";
        }

        return "P4";
    }

    // GENERATE DEFENCE RECOMMENDATIONS
    public List<String> generateRecommendations(
            String category,
            String severity) {

        List<String> recs = new ArrayList<>();

        switch (category != null
                ? category.toUpperCase(Locale.ENGLISH)
                : "OTHER") {

            case "PHISHING" -> {

                recs.add("Immediately isolate the affected email/message and do NOT click attachments or hyperlinked URLs.");

                recs.add("Collect email headers and forward to Defence SOC / Cyber Emergency Response Team (CERT-In).");

                recs.add("Force password resets and invalidate active sessions for any potentially compromised user accounts.");

                recs.add("Blacklist the sender domain and malicious IP/URL on defense perimeter email gateways and firewalls.");
            }

            case "RANSOMWARE" -> {

                recs.add("Sever network connectivity immediately (disconnect physical Ethernet cable and disable Wi-Fi/Bluetooth).");

                recs.add("DO NOT reboot or power off the machine to preserve volatile RAM forensic memory artifacts.");

                recs.add("Escalate immediately to the Defence Cyber Agency Incident Commander as P1 Critical.");

                recs.add("Verify integrity of offline immutable backups before any recovery attempts; do not pay extortion demands.");

                recs.add("Identify lateral movement vectors using Active Directory authentication and EDR audit logs.");
            }

            case "MALWARE" -> {

                recs.add("Quarantine the affected endpoint and terminate suspicious child processes (e.g. unauthorized PowerShell).");

                recs.add("Capture memory dump and hash of malicious binary (SHA256) for threat intelligence attribution.");

                recs.add("Perform enterprise-wide EDR scan for related Indicators of Compromise (IOCs).");

                recs.add("Deploy updated host intrusion prevention rules across all terminal defence nodes.");
            }

            case "NETWORK_INTRUSION" -> {

                recs.add("Block the attacker IP and subnet at the defence border firewall and perimeter IDS/IPS.");

                recs.add("Inspect firewall and netflow traffic logs for signs of lateral movement or beaconing.");

                recs.add("Enforce strict Network Access Control (NAC) and isolate the targeted VLAN segment.");

                recs.add("Review all exposed administrative ports (RDP 3389, SSH 22, SMB 445) and mandate MFA via VPN.");
            }

            case "DATA_BREACH" -> {

                recs.add("Immediately revoke API keys, service tokens, and access credentials associated with the compromised asset.");

                recs.add("Audit egress firewall, DLP, and cloud storage logs to identify exact scope and volume of exfiltrated data.");

                recs.add("Notify Defence Information Security Officer (DISO) and initiate statutory compliance protocols.");

                recs.add("Enforce cryptographic file-level encryption and restrict USB removable storage across endpoints.");
            }

            case "UNAUTHORIZED_ACCESS" -> {

                recs.add("Terminate active sessions for the targeted user account and enforce immediate multi-factor authentication (MFA).");

                recs.add("Audit authentication logs (Kerberos, LDAP, PAM) for privilege escalation attempts or unauthorized sudo access.");

                recs.add("Verify integrity of system audit logs and inspect scheduled cron jobs or startup services for persistence.");

                recs.add("Reset privileged credentials and review Role-Based Access Control (RBAC) grants.");
            }

            case "INSIDER_THREAT" -> {

                recs.add("Temporarily suspend physical access badges and digital credentials pending clearance review.");

                recs.add("Preserve workstation logs, removable media audit trails, and file transfer records.");

                recs.add("Coordinate discreetly with Defence Security Oversight and military intelligence officers.");

                recs.add("Review data Loss Prevention (DLP) alerts and off-hours activity patterns.");
            }

            case "DENIAL_OF_SERVICE" -> {

                recs.add("Engage Defence DDoS mitigation and upstream ISP traffic scrubbing services.");

                recs.add("Enable rate limiting on perimeter reverse proxies and ingress load balancers.");

                recs.add("Null-route targeted external IP addresses if high-volume volumetric reflection attack is confirmed.");

                recs.add("Switch to failover disaster recovery nodes to maintain mission-critical availability.");
            }

            default -> {

                recs.add("Conduct preliminary forensic triage and record all visible indicators (timestamps, logs, screenshots).");

                recs.add("Maintain communication with the SOC duty officer and document actions in incident work notes.");

                recs.add("Ensure endpoint antivirus definitions and operating system security patches are fully updated.");
            }
        }

        // Additional recommendation for HIGH or CRITICAL severity
        if ("CRITICAL".equalsIgnoreCase(severity)
                || "HIGH".equalsIgnoreCase(severity)) {

            recs.add("Priority Directive: Mobilize Cyber Defence Emergency Response Unit (CDERU) within 15 minutes.");
        }

        return recs;
    }

    // GENERATE EXPLANATION
    private String generateExplanation(
            String category,
            double confidence,
            String severity,
            List<String> matchedIndicators) {

        StringBuilder sb = new StringBuilder();

        sb.append(String.format(
                "AI Threat Engine classified this incident as %s with %.0f%% confidence. ",
                category.replace('_', ' '),
                confidence * 100
        ));

        if (!matchedIndicators.isEmpty()) {

            List<String> displayIndicators = matchedIndicators
                    .stream()
                    .distinct()
                    .limit(4)
                    .toList();

            sb.append("Detected threat indicators: ")
                    .append(String.join(", ", displayIndicators))
                    .append(". ");
        }

        sb.append(String.format(
                "Preliminary severity evaluated as %s based on potential operational impact on defence assets.",
                severity
        ));

        return sb.toString();
    }
}
