# LabBuddy 🧪

**One lab code. One shared screen. No more "wait, who was doing the pre-lab?"**

LabBuddy is a shared dashboard for lab partners. Engineering and CS students do most labs in pairs, but tracking the work ends up scattered across group chats and memory. Tasks get dropped, one partner quietly does most of the work, and deadlines slip. LabBuddy puts one lab on one shared screen: the same checklist, the same fair task split, and the same deadlines for both partners.

| | Version 1 | Version 2 |
|---|---|---|
| **Live site** | [project-sprint-lab-report-buddy-raj.vercel.app](https://project-sprint-lab-report-buddy-raj.vercel.app) | [labbuddy-sofe2800.vercel.app](https://labbuddy-sofe2800.vercel.app/) |
| **Source** | [yumnasiddqui/Project-Sprint-LabReport-Buddy](https://github.com/yumnasiddqui/Project-Sprint-Lab-Report-Buddy) | [farzeen-coder/labbuddy-sofe2800](https://github.com/farzeen-coder/labbuddy-sofe2800) |
| **Built for** | GDG x CS Project Sprint | SOFE 2800, Ontario Tech University |

---

## Version 1 vs Version 2

| | **Version 1** | **Version 2** |
|---|---|---|
| **Purpose** | Two-week sprint build, our first project together | Course project that extends v1 into a fuller product |
| **Team** | Farzeen, Yumna, Jubaida | Farzeen, Yumna, Jubaida + Fadil, Sameer |
| **Repo & deployment** | Yumna owns the repo and the Vercel deployment | Farzeen duplicated the v1 repo, owns the v2 repo, and set up the Vercel deployment |
| **Access** | Lab code only. No accounts, joining takes one step | ✅ **Login added**, plus the lab code |
| **Checklist** | ✅ Pre-lab / Post-lab tasks with progress bars | ✅ Carried over |
| **Partners + auto-split** | ✅ | ✅ Carried over |
| **Deadlines tracker** | ✅ Color-coded status | ✅ Carried over |
| **Percent error calculator** | ✅ | ✅ Carried over |
| **Export** | ❌ | ✅ **Added** [what gets exported, in what format] |
| **Design** | designed by Yumna | ✅ AI slop redesigned by Yumna |
| **Live sync** | Tabs re-read the database every 5 seconds | ✅ Carried over |

**In short:** v1 proved the idea. Two partners, one code, one shared screen. v2 makes it something you'd actually keep using: your own login, and a way to take your lab data out and into your report.

---

## How it works

A student creates a lab, enters both partners' names, and gets a 6-character code. The partner enters that code and both see the same data from then on.

**Try v1:** use the demo lab code `YWDLZJ` ("circuits lab 3").

### What's in a lab

| Tab | What you can do |
|---|---|
| **Checklist** | Add Pre-lab and Post-lab tasks, tick them off, delete them, and watch overall and per-section progress |
| **Partners** | See a progress card for each partner, assign tasks from a dropdown, and press **Auto-split** to share unassigned tasks evenly |
| **Deadlines** | Add due dates with color-coded status: red is overdue, yellow is due within 2 days, green is on track |
| **Percent error** | Enter a measured and an accepted value to get the percent error, rated close (≤5%), moderate (≤10%), or a large difference. Results can be saved while writing up the lab |

**Accessibility:** every form field has a label, progress bars announce their percentage to screen readers, errors are announced as alerts, the layout works on phones, and animations respect reduced-motion settings.

---

## Who made what

### Version 1

**Farzeen Farooq: Setup lead**
- Project setup, the Supabase database (`labs`, `tasks`, `deadlines`), the home page, and the lab dashboard
- **Deadlines tab**, with the day-counting logic in `deadlines.ts` (PR #1)
- Wrote the project progress report

**Yumna Siddiqui: Deployment lead & design**
- Owns the repository and set up the Vercel deployment, so every merge to `main` goes live automatically
- **Checklist tab**, with the progress logic in `progress.ts` (PR #3)
- **Percent error calculator**
- **Redesigned the whole look of the app.** The first design was generic and templated, so she gave it a cohesive identity: the dark theme, restyled components, and polished details like the fade-in animations

**Jubaida Khatun: Collaboration features**
- **Partners tab**: progress cards and task assignment from a dropdown (PR #2)
- **Auto-split algorithm** in `autoSplit.ts`, which shares unassigned tasks evenly without moving finished or already-assigned work

### Version 2

**Farzeen Farooq: Repo & deployment**
- Duplicated the v1 repository to start v2, and owns the v2 repo
- Set up the Vercel deployment, so every merge to `main` goes live automatically
- His v1 work (database, dashboard, Deadlines tab) carries over.
 - Merged everyone's v2 features into the redesign: resolved the merge conflicts, restyled the Log in, My Labs and Files screens to match the new design, and fixed the invisible "Add deadline" button
- Set up the Supabase tables and storage for the login and file features, and reviewed and merged the team's pull requests

**Fadil: User Login & Multi-Lab Dashboard**
- Added a log in button to every page.
- Added a user login page with Log in and Sign up.
- Added a lab page listing the student's labs, with progress bars, a join box, and a remove button.

**Sameer: File Uploads & Report Export**
- Added a Files tab to every lab: upload lab files (PDF, images, Word, Excel, PowerPoint, CSV, text) up to 10 MB, stored in Supabase Storage, with download and delete.
- Validates files before uploading (allowed type, not empty, 10 MB limit) and shows clear error messages; storage file names are cleaned so spaces or special characters can't break the path.
- Built the lab report export: one click downloads the whole lab (name, code, partners, progress, every task with its section, owner and status, deadlines with their status, and the file list) as **JSON** or **XML**.
- XML special characters (`&`, `<`, `>`, quotes) are escaped so the file is always valid; the logic lives in `src/lib/files.ts` and `src/lib/exportLab.ts`.

**Yumna**
- v1 features carried over into v2 and the ai-slop original design was redesigned into a more simpler and cleaner version.


**Jubaida**
-v1 features carried over into v2.

## How it's built

| Layer | Technology | Why |
|---|---|---|
| Frontend | Next.js (React) + TypeScript | Built-in routing, and TypeScript catches mistakes before users do |
| Styling | Tailwind CSS | Fast, consistent, responsive |
| Database | Supabase (PostgreSQL) | A real shared database both partners can read and write |
| Hosting | Vercel | Every merge to `main` goes live in about a minute |

**Data model.** Three tables: `labs` (name, code, partners), `tasks` (title, Pre-lab/Post-lab, assignee, done), and `deadlines` (title, due date). Tasks and deadlines are deleted along with their lab.

**Code structure.** Each tab is its own component (`Checklist`, `Partners`, `Deadlines`, `PercentError`), so we could build in parallel without overwriting each other. The rules behind each feature live in `src/lib/` (`progress.ts`, `autoSplit.ts`, `deadlines.ts`), which keeps them small and easy to test.

---

## Things we're proud of

**Fair auto-split.** Each unassigned, unfinished task goes to whichever partner has fewer open tasks, one at a time. Finished or already-assigned work never moves, and ties go to the first partner. With 2 open tasks vs 0 and 3 unassigned, the tasks go Partner 2, Partner 2, Partner 1, ending at 3 and 2.

**Deadline status that makes sense.** Status comes from whole days between today and the due date, counted from midnight, so something due today never turns "overdue" in the afternoon.

**Progress that can't break.** Ticked tasks divided by total tasks, rounded to a whole percent. An empty lab shows 0% instead of crashing on a divide-by-zero.

**Instant, honest feedback.** Ticking or assigning a task updates the screen immediately, then saves. If the save fails, the tab reloads the real data and shows an error, so the screen never drifts out of step with what's stored.

**Staying in sync.** Each tab re-reads the database every 5 seconds, so a partner on another laptop sees changes within moments.

---

## How we worked

- **Clear ownership.** Each person owned one tab and one logic file.
- **Shared foundation first.** The skeleton had a placeholder file for every feature, so everyone only replaced their own.
- **Branches and pull requests.** Every feature lived on its own branch and merged through a PR with a written description.
- **Peer review.** Nobody merged their own PR. Farzeen's was merged by Yumna, Jubaida's by Farzeen, and Yumna's by Jubaida.
- **Continuous deployment.** Every merge triggered a Vercel build, so the live site always matched `main`.
- **Testing.** Each feature was tested against a shared demo lab before its PR was opened.

---

## Run it locally

```bash
git clone https://github.com/farzeen-coder/labbuddy-sofe2800.git
cd labbuddy-sofe2800
npm install
npm run dev
```

Open http://localhost:3000. You'll need your own Supabase project in `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=your-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-key
```

---

Built at Ontario Tech University by **Farzeen Farooq, Yumna Siddiqui, Jubaida Khatun, Fadil Shahin, and Sameer Qureshi**. Thanks for checking it out! 💙
