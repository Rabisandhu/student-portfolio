# University Clubs Portal

**Course:** DevOps Fundamentals [Fall, 2026] — Assignment 01  
**Project:** Student Portfolio - University Club Information Website  
**Repository:** [https://github.com/Rabisandhu/student-portfolio](https://github.com/Rabisandhu/student-portfolio)

---

## 📌 Project Overview
The **University Clubs Portal** is an informational web application designed to introduce university students to various on-campus student clubs and societies. It serves as a central hub for new and continuing students to discover club categories, track upcoming events, learn the membership process, and celebrate club milestones and accomplishments.

---

## 📂 Project Structure

```text
student-portfolio/
├── .gitignore
├── README.md
├── src/
│   ├── index.html        # Main landing page introducing the portal & campus life
│   ├── clubs.html        # Overview of club categories (Tech, Sports, Cultural, Debates)
│   ├── events.html       # Schedule of upcoming events, workshops, and competitions
│   ├── join.html         # Onboarding guide, registration steps, and participation guidelines
│   └── highlights.html   # Showcases major achievements, awards, and event highlights
└── styles/
    └── style.css         # Shared stylesheet with responsive layout and media queries
```

---

## 👥 Page Assignments & Team Responsibilities

| Page | Description | Assigned Role |
| :--- | :--- | :--- |
| `src/index.html` | Portal home page, introduction to student clubs, core navigation | Team Lead |
| `src/clubs.html` | Details on club categories (Technology, Sports, Cultural, Debate) | Member 1 |
| `src/events.html` | Upcoming events calendar, workshops, seminars, and competitions | Member 2 |
| `src/join.html` | Membership guide, registration steps, meeting schedules | Member 3 |
| `src/highlights.html`| Major achievements, competition victories, hall of fame | Member 4 |

---

## 🌿 Git Branching Strategy & Workflow

This project adheres to professional Git branching and collaboration standards:

1. **`main`**: Production-ready code. Direct pushes are restricted.
2. **`develop`**: Active integration branch where features are gathered and tested before release.
3. **`feature/<page-name>`**: Individual feature branches created from `develop` by team members (e.g., `feature/clubs-page`).
4. **`release/v1.0`**: Release candidate branch created by the Team Lead for final testing and QA before production deployment.

### Pull Request & Review Requirements
- All feature work is submitted via Pull Requests targeting `develop`.
- PRs into `develop` require at least **2 approvals**.
- PRs into `main` require at least **3 approvals**.
- Feature branches are rebased with `origin/develop` prior to merge to maintain a clean commit history.

---

## 🚀 Getting Started

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Rabisandhu/student-portfolio.git
   cd student-portfolio
   ```

2. **Checkout develop branch:**
   ```bash
   git checkout develop
   ```

3. **Preview the website:**
   Open `src/index.html` in any modern web browser.


---

## 🔄 CI/CD Pipeline

Every push to `main` runs the workflow in `.github/workflows/deploy.yml`.

```text
push to main
     │
     ├─ Job 1: Automated Tests
     │    ├─ npm ci
     │    ├─ npm run test:ci      (Jest - 33 tests)
     │    └─ npm run build        (verifies the site builds)
     │
     ├─ Job 2: Deploy to Vercel   (needs: test)
     │    ├─ vercel pull          (fetch production settings)
     │    ├─ vercel build --prod  (build artifacts)
     │    └─ vercel deploy        (publish to production)
     │
     └─ Job 3: Load Test          (needs: deploy)
          ├─ install Apache JMeter
          ├─ drive traffic at the live site
          └─ fail the run if thresholds are breached
```

**Live site:** https://student-portfolio-teal-six.vercel.app

### Deployment model

Vercel's own Git integration is disabled in `vercel.json`:

```json
{ "git": { "deploymentEnabled": false } }
```

Nothing is configured by hand in the Vercel dashboard. A production
deployment can only be produced by this pipeline, and only after the test
job passes — `deploy` declares `needs: test`, so a failing test blocks the
release.

### Secrets

Vercel credentials are stored as encrypted GitHub repository secrets
(Settings → Secrets and variables → Actions) and are never committed:

| Secret | Purpose |
|---|---|
| `VERCEL_TOKEN` | Authenticates the Vercel CLI |
| `VERCEL_ORG_ID` | Identifies the Vercel account |
| `VERCEL_PROJECT_ID` | Identifies the project to deploy |

### Automated tests

`tests/pages.test.js` checks every page for:

- HTML5 doctype, `lang` attribute, non-empty `<title>`, responsive viewport
- A link to the shared stylesheet
- Navigation entries for all five pages (consistency across the site)
- **Broken internal links** — any `href` pointing to a missing `.html` file fails the build

### Build step

`scripts/build.mjs` assembles a clean `public/` directory from `src/` and
`styles/`, so the deployed output contains only the site itself — not tests,
workflows or `node_modules`.

### Load testing

After a successful deployment the pipeline runs a JMeter load test against
the live site (`tests/load/load-test.jmx`):

| Parameter | Value |
|---|---|
| Concurrent users | 10 |
| Ramp-up | 5 seconds |
| Loops per user | 3 |
| Pages per loop | 5 |
| Total requests | 150 |

Every request asserts an HTTP 200 response. JMeter's non-GUI mode always
exits 0 even when requests fail, so `scripts/check-load-results.mjs` parses
the `.jtl` output and fails the job when either threshold is breached:

- error rate above **0%**
- 95th percentile response time above **3000 ms**

The full JMeter HTML dashboard is uploaded as a build artifact
(`jmeter-load-report`) and can be downloaded from the run page.
