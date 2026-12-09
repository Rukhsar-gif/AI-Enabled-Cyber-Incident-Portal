# 🛡️ AI-Enabled Cyber Incident and Safety Web Portal for Defence

**Major Project | ThreatGuard – Defence Cyber Security Operations Center**

## Project Overview

The AI-Enabled Cyber Incident and Safety Web Portal for Defence is a full-stack cybersecurity incident management application designed to support incident reporting, threat assessment, investigation, monitoring and resolution.

The system combines rule-based intelligent threat analysis, automated risk assessment and security operations management within a centralized web portal.

This project is an academic prototype designed for defence-oriented cybersecurity use cases.

## Project Objectives

- Provide a centralized platform for cybersecurity incident reporting.
- Automate threat classification and risk assessment.
- Identify and prioritize critical security incidents.
- Provide cybersecurity mitigation recommendations.
- Support security analysts during incident investigation.
- Maintain role-based access control and accountability.
- Improve cybersecurity awareness and incident response.

## Key Features

### 1. AI-Based Threat Analysis

The backend includes a rule-based threat analysis module designed to support:

- Threat category classification.
- Confidence scoring.
- Severity assessment.
- Risk score calculation.
- Incident priority recommendations.
- Threat indicator identification.
- Category-specific mitigation recommendations.
- Analyst review of automated assessments.

The system uses deterministic rules rather than a trained machine-learning model.

### 2. SOC Copilot

An interactive security assistant that processes available incident records and supports:

- Automated incident summaries.
- Highest-risk incident identification.
- Critical threat identification.
- Cybersecurity mitigation recommendations.
- MITRE ATT&CK technique mapping.
- Investigation guidance.

The current Copilot uses keyword-based query matching and rule-based decision support without relying on an external generative AI service.

### 3. Incident Management

- Report new cybersecurity incidents.
- Track incident status and severity.
- Assign incidents to security analysts.
- Upload supporting evidence.
- Maintain investigation checklists.
- Collaborate through incident comments.
- Track incident resolution.

### 4. Dashboard and Analytics

- Total incident statistics.
- Critical and high-severity incident monitoring.
- Interactive charts and visual analytics.
- Risk-based incident prioritization.
- Incident filtering and searching.
- Incident lifecycle monitoring.

### 5. Authentication and Security

- JWT-based authentication.
- BCrypt password hashing.
- Role-based access control.
- Protected backend API endpoints.
- Password reset functionality.
- Administrative user management.

### 6. Reports and Documentation

- PDF incident report generation.
- CSV data export.
- Executive incident summaries.
- Investigation timelines.
- Audit logs.
- In-app notifications.

### 7. Category Management

Administrators can manage incident categories, update category descriptions and enable or disable categories.

## AI Implementation

The project uses a rule-based intelligent decision-support approach inspired by symbolic AI.

| Component | Approach |
|---|---|
| Threat analysis | Rule-based classification |
| Confidence assessment | Heuristic scoring |
| Risk assessment | Deterministic risk calculation |
| Incident prioritization | Risk-based sorting |
| SOC Copilot | Keyword-based query processing |
| Threat identification | Severity-based filtering |
| Mitigation | Predefined cybersecurity recommendations |
| MITRE ATT&CK | Rule-based technique mapping |

### AI Processing Workflow

1. A user reports a cybersecurity incident.
2. The system processes the incident description.
3. Predefined rules identify relevant threat indicators.
4. The threat analysis module suggests classification and risk assessment.
5. Mitigation recommendations are provided.
6. Security analysts review the assessment and investigate the incident.
7. Incident status and resolution details are recorded.

The current implementation does not require an external LLM API or model training. Google Gemini integration and machine-learning-based threat detection are proposed future enhancements.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React.js, Vite, JavaScript |
| Backend | Java 21, Spring Boot 3.3 |
| Database | PostgreSQL |
| ORM | Spring Data JPA, Hibernate |
| Authentication | Spring Security, JWT |
| Database migrations | Flyway |
| Caching | Redis |
| API documentation | Swagger / OpenAPI |
| AI approach | Rule-based reasoning and heuristic analysis |
| Security framework | MITRE ATT&CK |
| Version control | Git and GitHub |
| Build tools | Maven and npm |

## System Architecture

```mermaid
flowchart TD
    A[User / Security Analyst / Administrator] --> B[React Frontend]
    B --> C[Spring Boot REST API]
    C --> D[Authentication and Authorization]
    C --> E[Incident Management Service]
    C --> F[Rule-Based Threat Analysis]
    E --> G[(PostgreSQL Database)]
    F --> E
    E --> H[Risk Assessment]
    E --> I[Reports and Analytics]
    B --> J[SOC Copilot]
    J --> C
    J --> K[MITRE ATT&CK Mapping]
```

## User Roles

| Role | Responsibilities |
|---|---|
| User | Report incidents and track authorized incident records |
| Analyst | Investigate assigned incidents and review threat assessments |
| Administrator | Manage users, incidents, assignments and categories |
| Super Administrator | Protected administrative access |

## Installation and Setup

### Prerequisites

- Java JDK 21
- Apache Maven
- Node.js 20 or above
- PostgreSQL
- Redis, if required by the selected configuration
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/Rukhsar-gif/AI-Enabled-Cyber-Incident-Portal.git
cd AI-Enabled-Cyber-Incident-Portal
```

### 2. Configure the Database

Install and start PostgreSQL.

Create a `.env` file inside the `backend` directory and configure the required environment variables.

```env
SPRING_DATASOURCE_URL=jdbc:postgresql://localhost:5432/postgres
SPRING_DATASOURCE_USERNAME=postgres
SPRING_DATASOURCE_PASSWORD=your_database_password

JWT_SECRET=your_secure_base64_encoded_secret

REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_SSL=false

APP_SEED_ENABLED=false
```

Replace all placeholders with your own configuration values. Generate a unique cryptographically secure JWT secret.

Never commit actual passwords, API keys or JWT secrets to GitHub.

The first administrator can be configured using the application's administrator bootstrap environment variables.

### 3. Start the Backend

```bash
cd backend
mvn spring-boot:run
```

Backend URL:

http://localhost:8080

Flyway manages the database schema migrations during application startup.

### 4. Start the Frontend

Open a separate terminal from the project root.

```bash
cd frontend
npm install
npm run dev
```

Frontend URL:

http://localhost:5173

## API Documentation

Swagger UI:

http://localhost:8080/swagger-ui.html

| Endpoint | Purpose |
|---|---|
| `/api/v1/auth` | Authentication |
| `/api/v1/incidents` | Incident management |
| `/api/v1/analysis/analyze` | Threat analysis |
| `/api/v1/categories` | Category management |
| `/api/v1/users` | User management |
| `/api/v1/attachments` | Evidence management |
| `/api/v1/notifications` | Notifications |
| `/api/v1/audit-logs` | Audit logging |

## Project Structure

```text
AI-Enabled-Cyber-Incident-Portal/
├── backend/
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/
│   │   │   └── resources/
│   │   └── test/
│   └── pom.xml
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   └── utils/
│   └── package.json
├── docker-compose.yml
├── README.md
├── CHANGES.md
├── LICENSE
└── .gitignore
```

## Advantages

- Centralized cybersecurity incident management.
- Automated and explainable threat assessment.
- Improved incident prioritization.
- Structured security investigation workflows.
- Reduced manual effort in incident analysis.
- Role-based access to security information.
- No external generative AI dependency in the current threat analysis workflow.

## Limitations

- Threat analysis relies on predefined rules and heuristics.
- The SOC Copilot does not currently use a generative AI model.
- Automated classifications require analyst verification.
- The application is an academic prototype and has not been certified for operational defence deployment.

## Future Scope

- Google Gemini or locally hosted LLM integration.
- Machine-learning-based cyber threat classification.
- Real-time anomaly detection.
- Advanced threat intelligence integration.
- Automated security alert correlation.
- Predictive cybersecurity analytics.
- Enhanced monitoring and incident response automation.

## Academic Project Details

**Project Title:** AI-Enabled Cyber Incident and Safety Web Portal for Defence

**Project Type:** College Major Project

**Domain:** Cybersecurity, Artificial Intelligence and Full-Stack Web Development

**GitHub Repository:**  
https://github.com/Rukhsar-gif/AI-Enabled-Cyber-Incident-Portal

## Acknowledgements

This academic project is adapted from the open-source ThreatGuard Threat Incident Management System.

Original repository:

https://github.com/Pranav-0440/threat-incident-management

The adapted version focuses on defence-oriented cybersecurity incident management, rule-based threat assessment and security operations workflows.

Credit is retained for the original project and its contributors. Changes made in the adapted version are documented through the repository's commit history and CHANGES.md.

## License

This project retains the original MIT License. See the LICENSE file for details.
