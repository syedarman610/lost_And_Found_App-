// Supabase Edge Function: Push notification dispatcher on new private message
// Deploy with: supabase functions deploy notify-message

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

interface WebhookPayload {
  type: 'INSERT';
  table: string;
  record: {
    id: string;
    conversation_id: string;
    sender_id: string;
    body: string;
  };
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  const webhookSecret = Deno.env.get('WEBHOOK_SECRET');
  const providedSecret = req.headers.get('x-webhook-secret');
  if (!webhookSecret || providedSecret !== webhookSecret) {
    return new Response('Unauthorized', { status: 401 });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  if (!supabaseUrl || !serviceKey) {
    return new Response('Missing Supabase server credentials', { status: 500 });
  }

  const payload = (await req.json()) as WebhookPayload;
  if (payload.table !== 'messages' || payload.type !== 'INSERT') {
    return new Response(JSON.stringify({ ignored: true }), {
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const admin = createClient(supabaseUrl, serviceKey);

  const { data: conversation, error: convErr } = await admin
    .from('conversations')
    .select('id, item_id, poster_id, claimant_id')
    .eq('id', payload.record.conversation_id)
    .single();

  if (convErr || !conversation) {
    return new Response(JSON.stringify({ error: 'Conversation not found' }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const recipientId =
    payload.record.sender_id === conversation.poster_id
      ? conversation.claimant_id
      : conversation.poster_id;

  const { data: recipient } = await admin
    .from('users')
    .select('fcm_tokens')
    .eq('id', recipientId)
    .single();

  const { data: item } = await admin
    .from('items')
    .select('title')
    .eq('id', conversation.item_id)
    .single();

  const tokens = (recipient?.fcm_tokens ?? []) as string[];
  if (tokens.length === 0) {
    return new Response(JSON.stringify({ delivered: 0 }), {
      headers: { 'Content-Type': 'application/json' },
    });
  }

  // Forward to Expo / FCM push gateway when EXPO_ACCESS_TOKEN or FCM_SERVER_KEY is configured
  const messages = tokens.map((to) => ({
    to,
    sound: 'default',
    title: item?.title ? `New message: ${item.title}` : 'New CampusFind message',
    body: payload.record.body.slice(0, 120),
    data: {
      conversationId: conversation.id,
      itemId: conversation.item_id,
    },
  }));

  const pushRes = await fetch('https://exp.host/--/api/v2/push/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(messages),
  });

  return new Response(
    JSON.stringify({ delivered: tokens.length, status: pushRes.status }),
    { headers: { 'Content-Type': 'application/json' } }
  );
});
