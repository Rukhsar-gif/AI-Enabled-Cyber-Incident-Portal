# Changes made in this review

## Features added (to match the required feature list)
- **User role**: public sign-up now creates a plain `ROLE_USER`. Users can report incidents, upload evidence and see only their own incidents. Analyst/Admin rights are granted by an administrator (User Admin page now has a role dropdown: User / SOC Analyst / Administrator).
- **Category management (admin)**: new `incident_categories` table (migration `V7`), `CategoryController`/`CategoryService`, and a **Categories** admin page. The report form and the incident filter bar load the categories from the API (with a built-in fallback list).
- **Sample data**: `DataSeeder` creates demo accounts and 10 realistic incidents that go through the normal AI analysis (category, severity, risk score, recommendations). Enabled by `APP_SEED_ENABLED=true` (on automatically in the `local` profile). `APP_BOOTSTRAP_ADMIN_*` creates the first real administrator.
- Read-only incident page for plain users (status/assign/comment/checklist controls hidden and blocked).

## Bugs and security fixes
- JWT filter used the roles stored inside the token, so a demoted or changed account kept its old rights for up to 24 h. It now uses the roles loaded from the database on every request.
- Password rules: minimum 8 characters with a letter and a number, for both registration and password reset (was 6, no other rules). Frontend validation matches.
- `createIncident` no longer trusts client-supplied `id`, `resolvedAt` or AI-review fields.
- Role-guarded frontend routes (`/admin/*` redirect non-admins); backend rules were already in place.
- Debug logging of `org.springframework.security` turned down to WARN (it logs request details).
- `UserService` contained ~250 lines of commented-out duplicate code; removed.
- Report page: date-range `useMemo` was recomputed on every render (new `Date` objects in the dependency list). Fixed.
- ESLint: 15 errors fixed (now 0 problems). `npm run build` passes.
- README was out of date (said AI is client-side only and described a first-user admin bootstrap that no longer exists). Rewritten; `DocumentationAlignmentTest` updated to match.
- Added `backend/.env.example` and `frontend/.env.example`. The real `.env` files were left out of this zip.

## Not changed / things to check on your side
- `V5__add_ai_threat_assessment.sql` is an empty file and `V6` has the real AI columns. Left as-is because renaming or editing applied migrations breaks Flyway checksums on an existing database.
- The Java code could not be compiled or tested in the review environment (Maven Central is blocked there). New Java was checked for syntax only. Run `mvn test` before you rely on it.
- The `local` profile uses H2 together with `JSONB` columns from `V6`; confirm it starts on your machine. If not, run against PostgreSQL.
- Comment deletion only requires read permission on the incident; consider restricting it to the comment author or an admin.
