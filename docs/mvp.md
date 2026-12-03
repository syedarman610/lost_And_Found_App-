# CampusFind — MVP Specification

> **Target Platform:** Native Mobile App (iOS & Android via Flutter)  
> **Target Timeline:** 4-Week MVP Build  
> **Primary Users:** Students, Faculty, and Campus Security

---

## 1. Problem Statement

Students and faculty lose everyday essentials on campus—keys, ID cards, water bottles, chargers, laptops, and textbooks—and currently have no unified way to report or recover them. Reports are scattered across building front desks, bulletin boards, email listservs, and informal group chats, causing items to go unclaimed even when someone nearby has found them.

**MVP Goal:** Deliver a single, trusted Flutter mobile app where verified campus members can post lost or found items with a photo and location in under 60 seconds, search and filter active listings, and privately verify ownership and arrange a safe return.

---

## 2. MVP Users & Roles

| Role | Who They Are | Core MVP Permissions |
| :--- | :--- | :--- |
| **Student** | Enrolled students with a verified campus email | Browse/search feed, post lost or found items, answer verification prompts, message posters, mark own posts returned |
| **Faculty** | Professors, TAs, and department staff | Same as Student, with `Faculty` affiliation badge to build trust for items found in classrooms/labs |
| **Campus Security** | Designated campus safety & lost-and-found desk staff | All Student capabilities + **Security Staff Role**: mark items as "Held at Security Desk", log walk-in drop-offs, archive stale/spam posts, and resolve disputes |

---

## 3. Core MVP Scope (The 3 Pillars)

### Pillar 1: Post a Lost or Found Item (Photo + Location)
- **Status Toggle:** Clearly choose **Lost** or **Found**.
- **Photo Capture & Upload:** Take a photo with the native camera or choose from the photo library (compressed on-device before upload). Optional for *Lost* items if the owner has no photo; strongly encouraged for *Found* items (with a privacy reminder to cover sensitive ID/card numbers).
- **Campus Location Tagging:** Select from a curated campus building/zone selector (`CSIT Department`, `Electrical Department`, `Cafeteria`, `Mechanical Department`, `UET Mosque`, `Parking`, `Civil Department`, `Computer System Department`, `CMS`) plus an optional specific spot note (e.g., *"2nd floor quiet tables near window"*).
- **Item Metadata:** Title, category (`Electronics`, `Keys & IDs`, `Bags & Clothing`, `Books & Notes`, `Accessories`, `Other`), date/time lost or found, and short description.
- **Verification Question (for Found Items):** Poster sets one brief ownership check question (e.g., *"What sticker is on the back?"* or *"What keychain is attached?"*) to deter false claims without exposing the answer publicly.

### Pillar 2: Search & Filter Posts
- **Unified Feed:** Segmented feed (**All**, **Lost**, **Found**) ordered by most recent activity.
- **Keyword Search:** Instant search across item titles, descriptions, and location notes.
- **Structured Filters:**
  - **Status:** Lost / Found / Returned (Returned hidden by default, toggleable)
  - **Category:** Electronics, Keys & IDs, Bags & Clothing, Books & Notes, Accessories, Other
  - **Campus Location:** Filter by specific building or zone
  - **Time Window:** Today, Last 7 Days, Last 30 Days
  - **Custody Filter:** Show items currently **Held at Campus Security Desk**
- **Active Filter Summary:** Clear filter count and one-tap reset.

### Pillar 3: Privately Contact & Verify Ownership
- **Verification Gate:** When a user taps **"Claim Item"** on a Found item that has a verification question, they submit their answer first in a focused modal.
- **In-App Private 1-on-1 Chat:** Opening a claim creates a private chat thread tied to that specific item post (no personal phone numbers or emails exposed).
- **Security & Safe Meetup Prompts:** Quick-insert meetup suggestions inside chat (e.g., *"Meet at Cafeteria"* or *"Meet at CSIT Department entrance"* or *"Drop off at Campus Security Desk"*).
- **Resolution Workflow:** Poster taps **"Mark as Returned"**, transitioning the post out of active search results and locking further claims.

---

## 4. MVP Boundaries (In Scope vs. Out of Scope)

### Included in 4-Week MVP
- Campus email login (`.edu` / university domain OTP verification) + Security staff role assignment
- Push notifications for new private messages and claim responses
- Report/flag post action routed to Campus Security staff queue
- Security Staff badge and desk-custody toggle ("Held at Security Desk")
- Edit, close, or mark post as Returned

### Explicitly Deferred (Post-MVP / V2)
- Interactive indoor floorplans or live GPS heatmaps
- Automated AI image-matching between Lost and Found photos
- Campus SSO / SAML integration (replaces email OTP in V2 with university IT approval)
- Automated 30-day auction/donation inventory tracking for Security
- Multi-campus or public guest browsing without campus email
- Reward/tip payments

---

## 5. MVP Success Metrics (Launch Readiness & First 30 Days)

| Metric | Target | Why It Matters |
| :--- | :--- | :--- |
| **Time to Publish Post** | < 60 seconds | Ensures finders actually report items on the spot |
| **Verified Sign-Up Completion** | > 85% | Confirms campus email OTP flow has low friction |
| **Claim Response Time** | < 12 hours median | Measures whether push notifications + chat drive fast contact |
| **Item Return Rate** | > 35% of posted items marked Returned | Validates the end-to-end loop works in real campus conditions |
| **False Claim / Spam Rate** | < 2% flagged posts | Validates campus-email gating + verification question design |
