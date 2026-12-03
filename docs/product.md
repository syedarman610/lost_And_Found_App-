# CampusFind — Product Requirements Document (PRD)

> **Product Name:** CampusFind (Campus Lost-and-Found)  
> **Platforms:** iOS & Android (Native Mobile App in Flutter)  
> **Release Target:** 4-Week MVP  
> **Audience:** Students, Faculty, and Campus Security

---

## 1. Product Vision & Overview

CampusFind eliminates the frustration of losing belongings on campus by giving the entire university community one trusted, mobile-first place to report lost items, log found items on the spot, and safely coordinate returns. By restricting access to verified campus emails and embedding an ownership verification step into private chat, CampusFind balances speed with trust and privacy.

---

## 2. User Personas & Journeys

### Persona A: Maya — Undergraduate Student (Loser / Finder)
- **Context:** Rushes between classes; realizes she left her headphones or water bottle in the library or lecture hall.
- **Needs:** Quick keyword/location filtering on her phone, instant push alerts if a match is posted or someone replies, and safe meetup spots without sharing her personal phone number.

### Persona B: Dr. Patel — Faculty Member (Finder)
- **Context:** Finds a student's calculator or notebook at the front of a lecture hall after class.
- **Needs:** Snap a photo in 20 seconds, tag the lecture hall, and either hold it in office hours or drop it off at Campus Security without dealing with messy email chains.

### Persona C: Officer Ramirez — Campus Security Staff (Custodian & Moderator)
- **Context:** Manages the central Campus Security Lost & Found desk where dozens of IDs, keys, and wallets accumulate every week.
- **Needs:** A dedicated Security Staff role to log items turned into the desk, highlight items held in safe custody, remove inappropriate/duplicate listings, and close out returned items.

---

## 3. Functional Requirements

### 3.1 Authentication & Campus Role Verification
- **FR-1.1 Campus Email Login:** Users enter their official university email address (domain-validated, e.g., `@university.edu`) and sign in via a 6-digit one-time verification code (OTP).
- **FR-1.2 Profile Setup:** First-time users set Display Name, Campus Affiliation (`Student` or `Faculty`), and optional Department/Year.
- **FR-1.3 Security Staff Role:** Users whose campus email is in the Security Staff allowlist receive the `security` role automatically, unlocking the Security Dashboard, "Campus Security" verified badge, and custody/moderation tools.
- **FR-1.4 Session Persistence:** Secure token storage on-device so users remain signed in across app launches.

### 3.2 Posting Lost & Found Items
- **FR-2.1 Post Type:** Mandatory toggle between **Lost** ("I lost something") and **Found** ("I found something").
- **FR-2.2 Media Attachment:** Native camera capture or gallery selection (1–3 photos), resized/compressed on-device before upload.
- **FR-2.3 Structured Location:**
  - Required **Campus Building / Zone** selector from a standardized campus list.
  - Optional **Specific Spot** text field (e.g., *"Room 304 podium"*).
- **FR-2.4 Item Details:** Title (max 60 chars), Category (`Electronics`, `Keys & IDs`, `Bags & Clothing`, `Books & Notes`, `Accessories`, `Other`), Date/Time Lost or Found, and Description (max 500 chars).
- **FR-2.5 Ownership Verification Prompt (Found Posts):**
  - Poster sets a verification question (e.g., *"What sticker is on the back?"*) that claimants must answer before chatting.
  - Helpful prompt presets are offered (e.g., *"Describe a unique mark or sticker"*, *"Name an item inside the bag"*).
- **FR-2.6 Privacy Guardrail:** Reminder banner when uploading photos of IDs/wallets advising the finder to cover sensitive numbers (student ID number, license, credit cards).

### 3.3 Search, Discovery & Filtering
- **FR-3.1 Home Feed:** Chronological feed of active posts with segmented tabs (`All`, `Lost`, `Found`).
- **FR-3.2 Instant Search:** Search bar matching item title, description, building name, and spot note.
- **FR-3.3 Multi-Facet Filtering:** Filter sheet supporting:
  - Category (multi-select)
  - Campus Building / Zone (multi-select)
  - Date range (`Today`, `Last 7 days`, `Last 30 days`)
  - Custody status (`Held at Campus Security Desk` only)
  - Include Returned items toggle (off by default)
- **FR-3.4 Card Hierarchy:** Each feed card surfaces photo thumbnail, Lost/Found status indicator, Held-by-Security indicator (when applicable), title, building + relative time (e.g., *"CSIT Department · 2h ago"*).

### 3.4 Private Contact, Verification & Return Flow
- **FR-4.1 Claim Initiation:**
  - On a **Found** post with a verification question, tapping **"Claim Item"** opens a Verification Modal where the claimant enters their answer.
  - On a **Lost** post (or Found post without a question), tapping **"Contact Poster"** opens a short introductory message prompt (e.g., *"I think I found this at..."*).
- **FR-4.2 Private 1-on-1 Messaging:**
  - Dedicated thread per `(item_id, claimant_id)` pair.
  - The claimant's verification answer is pinned at the top of the thread so the poster can review it immediately.
  - Supports text messages and optional photo attachment.
- **FR-4.3 Safe Meetup & Handover Helpers:**
  - Quick-action chips in chat to suggest standard safe campus handoff locations (`Campus Security Desk`, `Cafeteria`, `CSIT Department`).
- **FR-4.4 Mark as Returned:**
  - Only the original poster (or Campus Security for desk-held items) can mark an item as **Returned**.
  - Marking as Returned updates the post status, removes it from default active search results, and displays a resolved banner in linked chat threads.
- **FR-4.5 Push Notifications:**
  - Triggered on: new claim/message received, claim thread reply, and item marked returned.

### 3.5 Campus Security Staff Capabilities
- **FR-5.1 Security Desk Drop-Off Logging:** Security staff can toggle **"Held at Campus Security Desk"** on new or existing Found posts and specify a pickup reference number (`SEC-XXXX`).
- **FR-5.2 Content Moderation:** Any user can report a post (spam, inappropriate photo, sensitive ID exposed, wrong location). Flagged posts appear in the Security Moderation Queue where staff can dismiss the report, mark Security Custody, or archive the post.
- **FR-5.3 Custody Transfer:** If a student/faculty finder turns an item in to Campus Security, Security staff can claim custody on the post so claimants are directed to the Security Desk with a pickup reference ID.

---

## 4. Non-Functional Requirements

- **Performance:** Cold app start under 2.5s; feed scroll at 60fps; image upload under 3s on standard 4G/campus Wi-Fi.
- **Privacy & Safety:**
  - Never display user email addresses or phone numbers in public posts or chat headers.
  - Verification questions are visible to claimants when claiming, while private chat remains strictly scoped to thread participants.
- **Reliability:** Graceful offline/poor-signal handling (cached recent feed, retry state on failed message/post uploads).
- **Accessibility:** Minimum 4.5:1 text contrast, 44x44pt minimum tap targets on iOS/Android, clear labels for screen readers (VoiceOver / TalkBack).
