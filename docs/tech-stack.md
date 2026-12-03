# CampusFind — Technology Stack & Architecture (Flutter)

> **Target Platform:** Native Mobile App (iOS & Android)  
> **UI Framework:** Flutter (Dart 3)  
> **Design Workflow:** `design/index.html` clickable browser prototype -> `lib/` Flutter implementation  
> **Delivery Constraint:** 4-Week MVP Build

---

## 1. High-Level Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                 iOS & Android Native App                    │
│                 Flutter 3.x + Dart 3 (lib/)                 │
│                                                             │
│  ┌──────────────┐  ┌────────────┐  ┌──────────┐  ┌────────┐│
│  │Material 3 +  │  │ChangeNotif.│  │image_    │  │google_ ││
│  │GoRouter /    │  │AppState &  │  │picker &  │  │fonts   ││
│  │Bottom Nav    │  │Repositories│  │compress  │  │Poppins ││
│  └──────┬───────┘  └─────┬──────┘  └────┬─────┘  └────────┘│
└─────────┼────────────────┼──────────────┼───────────────────┘
          │                │              │ HTTPS / WSS
          ▼                ▼              ▼
┌─────────────────────────────────────────────────────────────┐
│                    Supabase Backend (BaaS)                  │
│                                                             │
│  ┌──────────────┐  ┌──────────────────┐  ┌───────────────┐ │
│  │Supabase Auth │  │PostgreSQL + RLS  │  │Supabase       │ │
│  │Campus Email  │  │Items, Locations, │  │Storage        │ │
│  │OTP + Roles   │  │Chats, Reports    │  │(Item Photos)  │ │
│  └──────────────┘  └────────┬─────────┘  └───────────────┘ │
│                             │                               │
│  ┌──────────────────────────▼────────────────────────────┐ │
│  │  Supabase Realtime (Chat) + Edge Functions (Push)     │ │
│  └──────────────────────────┬────────────────────────────┘ │
└─────────────────────────────┼───────────────────────────────┘
                              │
                              ▼
              ┌───────────────────────────────┐
              │ Firebase Cloud Messaging /    │
              │ Apple Push Notification (APNs)│
              └───────────────────────────────┘
```

---

## 2. Flutter Client Stack (iOS & Android)

| Layer | Choice | Rationale for 4-Week MVP |
| :--- | :--- | :--- |
| **Framework** | **Flutter 3.x (Dart 3)** | Single Dart codebase compiles directly to ARM machine code for both iOS and Android at 60/120fps with consistent Material/Cupertino styling. |
| **Typography** | **`google_fonts` (Poppins)** | Loads Poppins (`400`, `500`, `600`, `700`) globally via `ThemeData.textTheme` and `GoogleFonts.poppinsTextTheme()`. |
| **Design Tokens** | **`lib/theme/app_theme.dart`** | Centralizes Campus Navy (`#1B2A4A`), Warm Amber (`#F59E0B`), Off-White (`#F8F9FA`), and semantic status colors matching `design/index.html`. |
| **Navigation** | **IndexedStack Bottom Nav + Named/Push Routes** | Preserves scroll position across the 5 core destinations (`Feed`, `Search`, `Post`, `Messages`, `Profile`) and supports clean modal routes for Verification & Chat. |
| **State Management** | **`ChangeNotifier` / `Provider` (or Riverpod)** | Lightweight, zero-boilerplate reactive state (`CampusFindState`) separating UI widgets from repository calls. |
| **Backend SDK** | **`supabase_flutter`** | Official Flutter client for Auth (OTP), PostgREST queries, Storage uploads, and Realtime WebSocket subscriptions. |
| **Media Capture** | **`image_picker` + `flutter_image_compress`** | Native iOS/Android camera & gallery picker with client-side JPEG compression (~1200px max edge). |
| **Local Secure Storage** | **`flutter_secure_storage`** | Persists session tokens in iOS Keychain and Android EncryptedSharedPreferences. |
| **Push Notifications** | **`firebase_messaging` + `flutter_local_notifications`** | Delivers APNs & FCM alerts for new claims, chat replies, and returned confirmations. |

---

## 3. Backend, Database & Services

| Layer | Choice | Rationale |
| :--- | :--- | :--- |
| **Backend Platform** | **Supabase** | Combines Auth, Postgres, File Storage, Realtime WebSockets, and Edge Functions—ideal for a 4-week MVP without managing custom backend infrastructure. |
| **Database** | **PostgreSQL (Supabase)** | Relational integrity for `items`, `conversations`, `messages`, and `reports`, plus full-text search (`tsvector` / `pg_trgm`) for keyword + multi-filter queries. |
| **Authentication** | **Supabase Auth (Email OTP)** | Passwordless 6-digit OTP to verified university email domains (e.g., `@campus.edu`). |
| **Role-Based Access Control** | **Postgres Role Column + Row-Level Security (RLS)** | Users table stores `role` (`student`, `faculty`, `security`). RLS enforces thread privacy and Security Staff moderation permissions. |
| **Object Storage** | **Supabase Storage** | Stores compressed item images under `item-photos/{user_id}/{item_id}.jpg` with size/MIME restrictions. |
| **Real-Time Messaging** | **Supabase Realtime (Postgres Changes)** | Streams new messages in `messages` directly into open Flutter chat screens via `StreamBuilder` / state listeners. |

---

## 4. Core Data Model

```
users
├── id (uuid, PK, matches auth.users)
├── email (text, unique, domain-validated)
├── display_name (text)
├── role (enum: 'student' | 'faculty' | 'security')
├── department_or_year (text, nullable)
├── fcm_tokens (text[])
└── created_at (timestamptz)

campus_locations
├── id (uuid, PK)
├── name (text)              -- e.g., "CSIT Department", "Electrical Department", "Cafeteria", "CMS"
├── zone (text)              -- e.g., "UET Mosque", "Parking", "Civil Department"
└── is_security_desk (bool)

items
├── id (uuid, PK)
├── poster_id (uuid, FK -> users.id)
├── post_type (enum: 'lost' | 'found')
├── status (enum: 'active' | 'returned' | 'archived')
├── title (text)
├── description (text)
├── category (enum: 'electronics' | 'keys_ids' | 'bags_clothing' | 'books_notes' | 'accessories' | 'other')
├── location_id (uuid, FK -> campus_locations.id)
├── location_detail (text, nullable)
├── occurred_at (timestamptz)
├── photo_urls (text[])
├── verification_question (text, nullable)
├── held_by_security (boolean, default false)
├── security_reference_code (text, nullable)
├── returned_to_user_id (uuid, FK -> users.id, nullable)
└── created_at (timestamptz)

conversations
├── id (uuid, PK)
├── item_id (uuid, FK -> items.id)
├── poster_id (uuid, FK -> users.id)
├── claimant_id (uuid, FK -> users.id)
├── verification_answer (text, nullable)
├── status (enum: 'open' | 'resolved' | 'closed')
├── last_message_at (timestamptz)
└── UNIQUE(item_id, claimant_id)

messages
├── id (uuid, PK)
├── conversation_id (uuid, FK -> conversations.id)
├── sender_id (uuid, FK -> users.id)
├── body (text)
├── attachment_url (text, nullable)
├── read_at (timestamptz, nullable)
└── created_at (timestamptz)

reports
├── id (uuid, PK)
├── item_id (uuid, FK -> items.id)
├── reporter_id (uuid, FK -> users.id)
├── reason (enum: 'sensitive_info' | 'spam' | 'inappropriate' | 'duplicate' | 'other')
├── notes (text, nullable)
├── status (enum: 'pending' | 'reviewed' | 'dismissed' | 'actioned')
└── created_at (timestamptz)
```

---

## 5. Security & Privacy Architecture

1. **Campus Domain Enforcement:** Auth hook / Postgres trigger rejects email sign-ups outside configured university domain(s).
2. **Security Staff Provisioning:** `security` role cannot be self-selected in the Flutter UI; it is granted via an admin-managed allowlist table (`security_staff_emails`).
3. **Private Chat Isolation (RLS):** `conversations` and `messages` rows are readable/writable strictly by `poster_id` and `claimant_id`. User emails are never included in public `items` projections.
4. **Abuse Prevention:** One-tap `Report Post` feeds directly into the Campus Security Moderation Queue.

---

## 6. Flutter Project Structure (`lib/`)

```
lib/
├── main.dart
├── theme/
│   └── app_theme.dart
├── models/
│   ├── app_user.dart
│   ├── campus_item.dart
│   ├── chat_thread.dart
│   └── moderation_report.dart
├── data/
│   └── campus_state.dart
├── widgets/
│   ├── item_card.dart
│   ├── status_badge.dart
│   └── verification_modal.dart
└── screens/
    ├── splash_screen.dart
    ├── login_screen.dart
    ├── otp_screen.dart
    ├── profile_setup_screen.dart
    ├── main_shell.dart
    ├── feed_screen.dart
    ├── search_screen.dart
    ├── create_post_screen.dart
    ├── item_detail_screen.dart
    ├── inbox_screen.dart
    ├── chat_screen.dart
    ├── profile_screen.dart
    └── security_dashboard_screen.dart
```
