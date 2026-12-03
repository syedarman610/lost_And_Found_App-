# CampusFind — Visual Design System & Full Screen Flow

> **Platform:** Native Mobile App (iOS & Android in Flutter)  
> **Clickable HTML Prototype:** `design/index.html`  
> **Primary Font:** Poppins  
> **Brand Palette:** Campus Navy, Warm Amber, and Crisp Off-White  
> **Design Tone:** High-trust, calm, utilitarian, and fast to scan on the move between classes.

---

## 1. Brand Identity & Color System

CampusFind balances **institutional trust** (Campus Navy for authority, security, and structure) with **approachable urgency** (Warm Amber for key calls to action and high-visibility highlights) over a **clean Off-White** reading surface.

### Brand Color Palette

| Token | Color Name | Hex | RGB | Usage |
| :--- | :--- | :--- | :--- | :--- |
| `--brand-navy` | **Campus Navy** | `#1B2A4A` | `27, 42, 74` | Primary headers, active tab icons, Security badges, primary dark surfaces |
| `--brand-navy-dark` | **Deep Navy** | `#111C33` | `17, 28, 51` | Splash screen background, pressed navy states |
| `--brand-navy-tint` | **Soft Navy Tint** | `#E8EDF5` | `232, 237, 245` | Selected filter chips, Security info banners, subtle icon containers |
| `--brand-amber` | **Warm Amber** | `#F59E0B` | `245, 158, 11` | Primary CTA buttons (`Post Item`, `Claim Item`), notification badges, highlight accents |
| `--brand-amber-pressed` | **Amber Pressed** | `#D97706` | `217, 119, 6` | Active/pressed button state for Warm Amber CTAs |
| `--brand-amber-tint` | **Warm Amber Tint** | `#FEF3C7` | `254, 243, 199` | Verification prompts, "New Claim" callouts, warning banners |
| `--surface-bg` | **Off-White Canvas** | `#F8F9FA` | `248, 249, 250` | App screen background |
| `--surface-card` | **Pure White** | `#FFFFFF` | `255, 255, 255` | Item cards, bottom sheets, input fields, tab bar |
| `--border-subtle` | **Mist Gray** | `#E5E7EB` | `229, 231, 235` | Card dividers, input outlines, subtle separators |

### Text & Semantic Status Colors

| Token | Color | Hex | Usage |
| :--- | :--- | :--- | :--- |
| `--text-primary` | **Ink Charcoal** | `#111827` | Headings, item titles, primary body text |
| `--text-secondary` | **Slate Gray** | `#4B5563` | Descriptions, building names, timestamps |
| `--text-muted` | **Cool Gray** | `#9CA3AF` | Placeholders, disabled labels |
| `--status-lost-fg` / `bg` | **Lost Crimson** | `#B91C1C` / `#FEE2E2` | `LOST` status badge (high-contrast indicator) |
| `--status-found-fg` / `bg` | **Found Emerald** | `#047857` / `#D1FAE5` | `FOUND` status badge |
| `--status-returned-fg` / `bg` | **Returned Slate** | `#374151` / `#F3F4F6` | `RETURNED` archived badge |
| `--status-security-fg` / `bg` | **Security Navy** | `#1B2A4A` / `#DBEAFE` | `HELD AT SECURITY DESK` trust badge |

> **Accessibility Note:** When placing text on `--brand-amber` (`#F59E0B`), always use **Deep Navy (`#111C33`)** or **Ink Charcoal (`#111827`)** rather than white text to guarantee > 7:1 WCAG AAA contrast.

---

## 2. Typography — Poppins

All screens use **Poppins** across four weights (`400 Regular`, `500 Medium`, `600 SemiBold`, `700 Bold`), loaded via Google Fonts in `design/index.html` and `google_fonts` in Flutter (`lib/theme/app_theme.dart`).

### Mobile Type Scale

| Style Role | Weight | Size / Line Height | Letter Spacing | Usage |
| :--- | :--- | :--- | :--- | :--- |
| **Display / Hero** | `Poppins-Bold` (700) | `28px / 34px` | `-0.4px` | Onboarding & Splash headers |
| **Screen Title (H1)** | `Poppins-Bold` (700) | `22px / 28px` | `-0.2px` | Top bar screen titles (`Campus Feed`, `Security Desk`) |
| **Section Heading (H2)** | `Poppins-SemiBold` (600) | `17px / 24px` | `0px` | Detail section titles, modal headers |
| **Card Title** | `Poppins-SemiBold` (600) | `15px / 20px` | `0px` | Item card titles, chat list names |
| **Body** | `Poppins-Regular` (400) | `14px / 21px` | `0px` | Item descriptions, chat bubbles, guidelines |
| **Button / CTA** | `Poppins-SemiBold` (600) | `15px / 20px` | `0.1px` | Primary and secondary buttons |
| **Caption / Meta** | `Poppins-Medium` (500) | `12px / 16px` | `0.1px` | Location + relative time, status indicators, filter chips |
| **Micro Label** | `Poppins-Medium` (500) | `11px / 14px` | `0.2px` | Bottom tab bar labels |

---

## 3. Core UI Components & Spatial Rules

- **Grid & Spacing:** 4pt base unit (`4, 8, 12, 16, 24, 32`). Standard screen horizontal padding is `16px`.
- **Tap Targets:** Minimum `44x44pt` hit area on all interactive buttons, chips, and back icons.
- **Border Radius:** `16px` for item cards and bottom sheets, `12px` for buttons and text inputs, `999px` for interactive filter chips.
- **Elevation:** Soft hairline border (`1px solid #E5E7EB`) on Pure White (`#FFFFFF`) cards resting on the Off-White (`#F8F9FA`) canvas.
- **Item Card Anatomy:**
  - Square `84x84px` rounded photo thumbnail (`12px` radius) or clean category icon placeholder if a Lost item has no photo.
  - Top row: `LOST` / `FOUND` status label + optional `Held at Security Desk` indicator.
  - Middle: Item Title (1–2 lines, `Poppins-SemiBold`).
  - Bottom: Campus Building + relative time (`CSIT Department · 25m ago`).

---

## 4. Full Screen Flow

### 4.1 End-to-End Navigation Map

```
[1. Splash Screen]
        │
        ├── (Valid Token) ───────────────────────────────────────────┐
        │                                                            │
        ▼ (Unauthenticated)                                          │
[2. Campus Email Login] ──► [3. 6-Digit OTP Verify]                  │
                                    │                                │
                        (New User)  ├──► [4. Profile & Role Setup]   │
                                    │               │                │
                                    ▼               ▼                ▼
                    ┌─────────────────────────────────────────────────────┐
                    │         [5. Main App Shell — Bottom Tab Bar]        │
                    │  (Feed)    (Search)    (+ Post)    (Inbox)  (Me)    │
                    └───┬───────────┬───────────┬──────────┬───────┬──────┘
                        │           │           │          │       │
          ┌─────────────┘           │           │          │       └──────────────┐
          ▼                         ▼           ▼          ▼                      ▼
[5A. Home Feed]           [5B. Search &     [6. Create   [7. Messages     [8. Profile &
  • All / Lost / Found      Filter Sheet]     Post Flow]    Inbox]           My Posts]
  • Quick Building Chips    • Keyword         • Lost/Found   • Active          • Active /
  • Pull-to-Refresh         • Category        • Photo Pick     Claims            Returned
          │                 • Building        • Location     • Unread          • Notifications
          │                 • Date Range      • Verify Q       Counts          • [If Security]
          │                 • Security Only   • Preview          │               ▼
          └──────────┬──────────────┘             │              │       [8A. Campus Security
                     ▼                            │              │        Staff Dashboard]
            [9. Item Detail Screen] ◄─────────────┘              │        • Log Desk Drop-off
              • Photo Viewer                                     │        • Moderation Queue
              • Location + Description                           │        • Custody Actions
              • Security Custody Badge                           │
              • Report Post Sheet                                │
                     │                                           │
                     ├── (Own Post) ──► Edit / Mark Returned     │
                     │                                           │
                     └── (Other's Post)                          │
                              │                                  │
                              ▼                                  │
                 [10. Verification Prompt Modal]                 │
                   (If Found + Verify Question)                  │
                              │                                  │
                              ▼                                  ▼
                 [11. Private 1-on-1 Chat Thread] ◄──────────────┘
                   • Pinned Verification Answer
                   • Safe Meetup Spot Quick-Chips
                   • Photo Reply & "Mark as Returned" Action
```

---

### 4.2 Screen-by-Screen Specification

1. **Splash Screen:** Deep Navy (`#111C33`) full-bleed background, centered CampusFind shield-pin emblem in Warm Amber (`#F59E0B`), and wordmark in `Poppins-Bold`. Checks token and routes to Login or Home Feed.
2. **Campus Email Login:** Off-White (`#F8F9FA`) canvas, Campus Navy header, university email input (`@campus.edu`), and Warm Amber `Send Verification Code` CTA.
3. **6-Digit OTP Verification:** 6-digit verification code input, resend timer, and automatic detection of `security` staff allowlist accounts.
4. **First-Time Profile Setup:** Display Name, Campus Affiliation (`Student` / `Faculty`), Department/Year, and notification permission prompt.
5. **Home Feed (Tab 1):** Campus Navy header, `All | Lost | Found` segmented control, quick building/Security chips, and scrollable item cards.
6. **Search & Filter (Tab 2):** Instant keyword search + Filter Bottom Sheet (Post Type, Category, Campus Building, Date Range, `Held at Security Desk` toggle, `Include Returned` toggle).
7. **Create Post Flow (Tab 3 — `+ Post`):** Lost vs. Found cards, photo picker with privacy reminder for IDs/keys, building + specific spot inputs, verification question builder (with presets), and `Publish Post` CTA.
8. **Messages Inbox (Tab 4):** Active claim conversations grouped with item thumbnail, counterparty name + role badge, last message preview, and unread indicator.
9. **Profile & My Posts (Tab 5):** Campus Navy identity card, Active/Returned post tabs, role-gated `Open Security Staff Dashboard` entry card, and Sign Out.
10. **Campus Security Staff Dashboard:** `Log Desk Drop-Off` with `SEC-XXXX` reference code, `Moderation Queue` for reported posts (`Dismiss`, `Mark Security Custody`, `Archive`), and `Desk Inventory` lookup.
11. **Item Detail Screen:** Hero photo, Lost/Found + Held-by-Security indicators, location + spot note, description, poster role, `Report Post` action, and sticky bottom CTA (`Claim Item` / `I Found This` / `Mark as Returned`).
12. **Verification Prompt Modal:** Displays poster's ownership check question and collects the claimant's answer before opening chat.
13. **Private 1-on-1 Chat Thread:** Pinned verification answer card at top, real-time message stream, Safe Meetup quick-chips (`Campus Security Desk`, `Cafeteria`, `CSIT Department`), and `Mark as Returned` confirmation.
