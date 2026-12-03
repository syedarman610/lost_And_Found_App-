# CampusFind — 4-Week MVP Implementation Plan

> **Target Platform:** Native Mobile App (iOS & Android via Flutter)  
> **Timeline:** 4 Weeks (4 Weekly Sprints)  
> **Goal:** Validate every screen in `design/index.html`, port 1-to-1 to Flutter (`lib/`), and ship signed beta builds to TestFlight (iOS) and Google Play Internal Testing (Android).

---

## Timeline Overview

```
Week 1: Approved HTML Design + Flutter Foundation & Campus Auth
Week 2: Item Posting, Photo Pipeline & Search/Filter Feed
Week 3: Verification Modal, Private Chat & Push Notifications
Week 4: Campus Security Staff Dashboard, QA & Beta Release
```

---

## Week 1: Clickable Design Approval, Flutter Foundation & Auth

### Deliverables
1. **Clickable HTML Design & Token Lock (`design/index.html` -> `lib/theme/app_theme.dart`)**
   - Build and review every screen as a real clickable page in `design/index.html`.
   - Configure Flutter project (`pubspec.yaml`), `google_fonts` (Poppins `400`, `500`, `600`, `700`), and Campus Navy / Warm Amber / Off-White theme tokens.
2. **Backend Schema & Seed Data (Supabase)**
   - Create `users`, `campus_locations`, `items`, `conversations`, `messages`, and `reports` tables.
   - Configure Row-Level Security (RLS) policies and Security Staff email allowlist.
3. **Authentication & Onboarding Screens (`lib/screens/`)**
   - Implement Splash, Campus Email Login (domain check), 6-Digit OTP Verification, and First-Time Profile Setup.
   - Build the 5-tab `MainShell` (`Feed`, `Search`, `+ Post`, `Messages`, `Profile`).

---

## Week 2: Posting Flow, Feed & Search/Filter

### Deliverables
1. **Photo Capture & Storage Pipeline**
   - Integrate `image_picker` and `flutter_image_compress` to resize/compress camera and gallery photos on-device before uploading to Supabase Storage.
2. **Create Post Flow (`create_post_screen.dart`)**
   - Lost vs. Found selector, photo attachment, campus building picker + specific spot note, category selector, verification question builder with presets, and Keys & IDs privacy reminder.
3. **Home Feed & Item Detail (`feed_screen.dart`, `item_detail_screen.dart`)**
   - `All | Lost | Found` segmented tabs, quick building/Security chips, item cards, full Item Detail view, and owner Edit/Delete controls.
4. **Search & Multi-Facet Filter Sheet (`search_screen.dart`)**
   - Full-text keyword search + filter bottom sheet (`category`, `building`, `date_range`, `held_by_security`, `include_returned`).

---

## Week 3: Verification Modal, Private Chat & Push Notifications

### Deliverables
1. **Claim Verification Prompt (`verification_modal.dart`)**
   - Modal showing poster's ownership check question; enforces answer submission before creating/opening the private chat thread.
2. **Real-Time 1-on-1 Chat (`inbox_screen.dart`, `chat_screen.dart`)**
   - Messages Inbox with unread counts and item context.
   - Chat screen with pinned verification answer card, Supabase Realtime stream, and Safe Meetup quick-chips (`Campus Security Desk`, `Cafeteria`, `CSIT Department`).
3. **Return Resolution & Push Notifications**
   - **"Mark as Returned"** confirmation flow locking further claims.
   - APNs & FCM push notifications via `firebase_messaging` + Supabase Edge Function for new claims/messages.

---

## Week 4: Campus Security Staff Tools, QA & Beta Launch

### Deliverables
1. **Campus Security Staff Dashboard (`security_dashboard_screen.dart`)**
   - `Log Desk Drop-Off` fast form with `SEC-XXXX` reference codes.
   - `Moderation Queue` for reported posts (`Dismiss`, `Mark Security Custody`, `Archive`).
   - `Desk Inventory` lookup view for counter pickups.
2. **UI Polish & Physical Device QA**
   - Audit Poppins scale, Campus Navy/Warm Amber contrast, empty/error states, `44x44` tap targets, and RLS isolation tests on iOS & Android hardware.
3. **Beta Distribution**
   - Ship TestFlight (iOS) and Google Play Internal Testing (Android) builds and onboard Campus Security + student pilot testers.
