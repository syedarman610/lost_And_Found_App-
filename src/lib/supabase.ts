import { createClient, type SupabaseClient } from '@supabase/supabase-js';

export type DbUserRole = 'student' | 'faculty' | 'security';

export interface DbUser {
  id: string;
  email: string;
  display_name: string;
  role: DbUserRole;
  department_or_year: string;
}

export interface DbItem {
  id: string;
  poster_id: string;
  poster_name: string;
  poster_role: DbUserRole;
  post_type: 'lost' | 'found';
  status: 'active' | 'returned' | 'archived';
  title: string;
  description: string;
  category: string;
  building: string;
  location_detail: string;
  photo_urls: string[];
  verification_question: string;
  held_by_security: boolean;
  security_reference_code: string;
  created_at: string;
}

export interface DbConversation {
  id: string;
  item_id: string;
  poster_id: string;
  claimant_id: string;
  verification_question: string;
  verification_answer: string;
  status: 'open' | 'resolved' | 'closed';
  last_message_at: string;
}

export interface DbMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  created_at: string;
}

export interface DbReport {
  id: string;
  item_id: string;
  reporter_id: string;
  reporter_name: string;
  reason: string;
  status: 'pending' | 'reviewed' | 'dismissed' | 'archived';
  created_at: string;
}

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const supabaseAnonKey =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

export const isSupabaseConfigured =
  supabaseUrl.startsWith('https://') && supabaseAnonKey.length > 0;

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

export function isSafeImageUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/src/assets/')) return true;
  if (url.startsWith('data:image/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(diffMs) || diffMs < 60_000) return 'Just now';
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export async function sendSupabaseOtp(email: string) {
  if (!supabase) return;
  const { error } = await supabase.auth.signInWithOtp({
    email: email.trim().toLowerCase(),
  });
  if (error) throw error;
}

export async function verifySupabaseOtp(email: string, token: string) {
  if (!supabase) return;
  const { error } = await supabase.auth.verifyOtp({
    email: email.trim().toLowerCase(),
    token: token.trim(),
    type: 'email',
  });
  if (error) throw error;
}

export async function signOutSupabase() {
  if (!supabase) return;
  await supabase.auth.signOut();
}

export async function fetchCurrentSupabaseUser(): Promise<DbUser | null> {
  if (!supabase) return null;
  const { data: authData } = await supabase.auth.getUser();
  const authUser = authData.user;
  if (!authUser) return null;

  const { data, error } = await supabase
    .from('users')
    .select('id, email, display_name, role, department_or_year')
    .eq('id', authUser.id)
    .maybeSingle();

  if (error || !data) return null;
  return data as DbUser;
}

export async function updateSupabaseProfile(
  userId: string,
  displayName: string,
  role: DbUserRole,
  department: string
) {
  if (!supabase) return;
  const payload: Record<string, string> = {
    display_name: displayName.trim(),
    department_or_year: department.trim(),
    updated_at: new Date().toISOString(),
  };
  if (role !== 'security') {
    payload.role = role;
  }
  const { error } = await supabase.from('users').update(payload).eq('id', userId);
  if (error) throw error;
}

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export async function uploadSupabaseItemPhoto(
  userId: string,
  file: File
): Promise<string> {
  if (!supabase) throw new Error('Supabase is not configured');
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Only JPEG, PNG, or WebP images are allowed.');
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('Image must be smaller than 5 MB.');
  }
  const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
  const path = `${userId}/${Date.now()}.${ext}`;
  const { error } = await supabase.storage
    .from('item-photos')
    .upload(path, file, { contentType: file.type, upsert: false });
  if (error) throw error;
  const { data } = supabase.storage.from('item-photos').getPublicUrl(path);
  return data.publicUrl;
}

export async function fetchSupabaseItems(): Promise<DbItem[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('items')
    .select('*')
    .neq('status', 'archived')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []) as DbItem[];
}

export async function createSupabaseItem(input: {
  posterId: string;
  posterName: string;
  posterRole: DbUserRole;
  postType: 'lost' | 'found';
  title: string;
  category: string;
  building: string;
  locationDetail: string;
  description: string;
  photoUrl: string;
  verificationQuestion: string;
  heldBySecurity: boolean;
  securityRef: string;
}): Promise<DbItem | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('items')
    .insert({
      poster_id: input.posterId,
      poster_name: input.posterName,
      poster_role: input.posterRole,
      post_type: input.postType,
      status: 'active',
      title: input.title,
      category: input.category,
      building: input.building,
      location_detail: input.locationDetail,
      description: input.description,
      photo_urls: input.photoUrl ? [input.photoUrl] : [],
      verification_question: input.verificationQuestion,
      held_by_security: input.heldBySecurity,
      security_reference_code: input.securityRef,
    })
    .select()
    .single();
  if (error) throw error;
  return data as DbItem;
}

export async function markSupabaseItemReturned(itemId: string) {
  if (!supabase) return;
  const { error } = await supabase
    .from('items')
    .update({ status: 'returned', updated_at: new Date().toISOString() })
    .eq('id', itemId);
  if (error) throw error;
}

export async function markSupabaseHeldBySecurity(
  itemId: string,
  refCode: string
) {
  if (!supabase) return;
  const { error } = await supabase
    .from('items')
    .update({
      held_by_security: true,
      security_reference_code: refCode,
      updated_at: new Date().toISOString(),
    })
    .eq('id', itemId);
  if (error) throw error;
}

export async function fetchSupabaseConversations(currentUserId: string) {
  if (!supabase) return [];
  const { data: convs, error } = await supabase
    .from('conversations')
    .select('*')
    .order('last_message_at', { ascending: false });
  if (error || !convs) return [];

  const result = [];
  for (const conv of convs as DbConversation[]) {
    const peerId =
      conv.poster_id === currentUserId ? conv.claimant_id : conv.poster_id;

    const { data: peer } = await supabase
      .from('user_profiles')
      .select('display_name, role')
      .eq('id', peerId)
      .maybeSingle();

    const { data: msgs } = await supabase
      .from('messages')
      .select('id, sender_id, body, created_at')
      .eq('conversation_id', conv.id)
      .order('created_at', { ascending: true });

    result.push({
      conv,
      peerName: (peer?.display_name as string) || 'Campus Member',
      peerRole: ((peer?.role as DbUserRole) || 'student') as DbUserRole,
      messages: (msgs ?? []) as DbMessage[],
    });
  }
  return result;
}

export async function createSupabaseConversation(input: {
  itemId: string;
  posterId: string;
  claimantId: string;
  verificationQuestion: string;
  verificationAnswer: string;
}) {
  if (!supabase) return null;
  const { data: existing } = await supabase
    .from('conversations')
    .select('id')
    .eq('item_id', input.itemId)
    .eq('claimant_id', input.claimantId)
    .maybeSingle();
  if (existing) return existing.id as string;

  const { data, error } = await supabase
    .from('conversations')
    .insert({
      item_id: input.itemId,
      poster_id: input.posterId,
      claimant_id: input.claimantId,
      verification_question: input.verificationQuestion,
      verification_answer: input.verificationAnswer,
    })
    .select('id')
    .single();
  if (error) throw error;
  const convId = data.id as string;

  await sendSupabaseMessage(
    convId,
    input.claimantId,
    `Verification note: "${input.verificationAnswer}". Could we arrange a return?`
  );
  return convId;
}

export async function sendSupabaseMessage(
  conversationId: string,
  senderId: string,
  body: string
) {
  if (!supabase) return;
  const { error } = await supabase.from('messages').insert({
    conversation_id: conversationId,
    sender_id: senderId,
    body: body.trim(),
  });
  if (error) throw error;
}

export async function submitSupabaseReport(input: {
  itemId: string;
  reporterId: string;
  reporterName: string;
  reason: string;
}) {
  if (!supabase) return;
  const { error } = await supabase.from('reports').insert({
    item_id: input.itemId,
    reporter_id: input.reporterId,
    reporter_name: input.reporterName,
    reason: input.reason,
  });
  if (error) throw error;
}

export async function fetchSupabaseReports(): Promise<DbReport[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('reports')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) return [];
  return (data ?? []) as DbReport[];
}

export async function resolveSupabaseReport(
  reportId: string,
  itemId: string,
  archiveItem: boolean
) {
  if (!supabase) return;
  const { error } = await supabase
    .from('reports')
    .update({ status: archiveItem ? 'archived' : 'dismissed' })
    .eq('id', reportId);
  if (error) throw error;
  if (archiveItem) {
    const { error: itemErr } = await supabase
      .from('items')
      .update({ status: 'archived' })
      .eq('id', itemId);
    if (itemErr) throw itemErr;
  }
}
