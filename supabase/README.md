# CampusFind Supabase Backend

## Setup

1. Create a Supabase project and run the migrations + seed script:
   ```bash
   supabase link --project-ref <your-project-ref>
   supabase db push
   supabase db execute --file supabase/seed.sql
   ```
2. Deploy the message notification Edge Function (optional for push alerts):
   ```bash
   supabase secrets set WEBHOOK_SECRET=<your-random-secret>
   supabase functions deploy notify-message
   ```
3. Configure environment variables (see `.env.example`):
   - **Web Preview (`.env`)**: `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
   - **Flutter App**:
     ```bash
     flutter run \
       --dart-define=SUPABASE_URL=https://your-project.supabase.co \
       --dart-define=SUPABASE_ANON_KEY=your-anon-key
     ```
