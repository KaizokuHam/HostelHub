# Contributing to Hostel Management System

Welcome! We appreciate your interest in improving the Hostel Management System. To maintain code quality and structural discipline, please follow these guidelines when contributing.

---

## 1. Code of Conduct

We expect all contributors to maintain respectful communication, write clear documentation, and ensure code safety.

---

## 2. Getting Started

1. Fork the repository on GitHub.
2. Clone your fork locally:
   ```bash
   git clone https://github.com/KaizokuHam/hostel.git
   ```
3. Set up the development database and dependencies by running:
   ```bash
   cd hostel/startup
   "Setup Database.bat"
   ```

---

## 3. Branching Strategy

Adhere to the following branch naming conventions:
- **Features:** `feature/short-description` (e.g. `feature/online-payments`)
- **Bug Fixes:** `bugfix/issue-description` (e.g. `bugfix/broken-pdf-margins`)
- **Refactoring:** `refactor/component-name` (e.g. `refactor/auth-context`)
- **Documentation:** `docs/page-title` (e.g. `docs/api-updates`)

---

## 4. Commit Message Guidelines

We enforce clean commit histories. Use the following prefix format:

```
type(scope): description
```

### Types:
- `feat`: A new feature (e.g. `feat(payments): integrate Razorpay checkout`)
- `fix`: A bug fix (e.g. `fix(uploads): resolve relative directory serving`)
- `docs`: Documentation modifications (e.g. `docs(api): add settings endpoint schemas`)
- `style`: Formatting, missing semi-colons (no code changes)
- `refactor`: Code reorganization with no business logic changes
- `test`: Adding or correcting tests

### Example:
`feat(auth): add failed login lock timer logic`

---

## 5. Coding Standards & Conventions

### Directory Layout
Keep files grouped within their respective backend and frontend structures:
- Place React pages in [frontend/src/pages/](file:///c:/Users/HP/OneDrive/Desktop/hostel/frontend/src/pages).
- Place React reusable modules in [frontend/src/components/](file:///c:/Users/HP/OneDrive/Desktop/hostel/frontend/src/components).
- Place API routes in [backend/src/routes/](file:///c:/Users/HP/OneDrive/Desktop/hostel/backend/src/routes).
- Place database schema fields in [backend/prisma/schema.prisma](file:///c:/Users/HP/OneDrive/Desktop/hostel/backend/prisma/schema.prisma).

### Development Practices
1. **ESModules:** Both client and server codes utilize ESModule imports (`import ... from '...'`).
2. **Error Handling:** Always wrap asynchronous data requests in `try/catch` scopes and log server exceptions using the Winston `logger` wrapper.
3. **Database Security:** Always use Prisma parameterized queries (native or raw) to protect against SQL injections.
4. **Theme Alignment:** Use standard CSS custom properties defined in `index.css` rather than writing ad-hoc utility styles.

---

## 6. Pull Request Protocol

1. Keep your PRs small and focused on a single issue or feature.
2. Ensure the code compiles, database migrations execute cleanly, and startup scripts work.
3. Update the [CHANGELOG.md](file:///c:/Users/HP/OneDrive/Desktop/hostel/CHANGELOG.md) to record additions or modifications.
4. Submit the PR targeting the `main` branch.
