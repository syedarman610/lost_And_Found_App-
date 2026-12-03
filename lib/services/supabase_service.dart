import 'dart:io';
import 'package:supabase_flutter/supabase_flutter.dart';
import '../models/models.dart';

class SupabaseService {
  static const String supabaseUrl = String.fromEnvironment('SUPABASE_URL');
  static const String supabaseAnonKey =
      String.fromEnvironment('SUPABASE_ANON_KEY');

  static bool get isConfigured =>
      supabaseUrl.isNotEmpty && supabaseAnonKey.isNotEmpty;

  static SupabaseClient? get client =>
      isConfigured ? Supabase.instance.client : null;

  static Future<void> initializeIfConfigured() async {
    if (!isConfigured) return;
    await Supabase.initialize(
      url: supabaseUrl,
      anonKey: supabaseAnonKey,
    );
  }

  static UserRole parseRole(String? raw) {
    switch (raw) {
      case 'security':
        return UserRole.security;
      case 'faculty':
        return UserRole.faculty;
      default:
        return UserRole.student;
    }
  }

  static Future<void> sendEmailOtp(String email) async {
    final c = client;
    if (c == null) return;
    await c.auth.signInWithOtp(email: email.trim().toLowerCase());
  }

  static Future<void> verifyEmailOtp(String email, String token) async {
    final c = client;
    if (c == null) return;
    await c.auth.verifyOTP(
      email: email.trim().toLowerCase(),
      token: token.trim(),
      type: OtpType.email,
    );
  }

  static Future<void> signOut() async {
    final c = client;
    if (c == null) return;
    await c.auth.signOut();
  }

  static Future<AppUser?> fetchCurrentUser() async {
    final c = client;
    final authUser = c?.auth.currentUser;
    if (c == null || authUser == null) return null;

    final data = await c
        .from('users')
        .select('id, email, display_name, role, department_or_year')
        .eq('id', authUser.id)
        .maybeSingle();

    if (data == null) return null;
    return AppUser(
      id: data['id'] as String,
      name: (data['display_name'] as String?) ?? 'Campus Member',
      email: (data['email'] as String?) ?? authUser.email ?? '',
      role: parseRole(data['role'] as String?),
      department: (data['department_or_year'] as String?) ?? '',
    );
  }

  static Future<void> updateProfile({
    required String name,
    required UserRole role,
    required String department,
  }) async {
    final c = client;
    final uid = c?.auth.currentUser?.id;
    if (c == null || uid == null) return;

    final updates = <String, dynamic>{
      'display_name': name.trim(),
      'department_or_year': department.trim(),
      'updated_at': DateTime.now().toIso8601String(),
    };
    if (role != UserRole.security) {
      updates['role'] = role.name;
    }
    await c.from('users').update(updates).eq('id', uid);
  }

  static Future<String?> uploadItemPhoto(String localPath) async {
    final c = client;
    final uid = c?.auth.currentUser?.id;
    if (c == null || uid == null) return null;

    final file = File(localPath);
    if (!await file.exists()) return null;
    final ext = localPath.split('.').last.toLowerCase();
    final safeExt = (ext == 'png' || ext == 'webp') ? ext : 'jpg';
    final objectPath = '$uid/${DateTime.now().millisecondsSinceEpoch}.$safeExt';

    await c.storage.from('item-photos').upload(objectPath, file);
    return c.storage.from('item-photos').getPublicUrl(objectPath);
  }

  static Future<List<CampusItem>> fetchItems() async {
    final c = client;
    if (c == null) return [];

    final rows = await c
        .from('items')
        .select()
        .neq('status', 'archived')
        .order('created_at', ascending: false);

    return (rows as List<dynamic>).map((raw) {
      final row = raw as Map<String, dynamic>;
      final photos = (row['photo_urls'] as List<dynamic>?) ?? const [];
      return CampusItem(
        id: row['id'] as String,
        type: row['post_type'] == 'lost' ? PostType.lost : PostType.found,
        status: row['status'] == 'returned'
            ? ItemStatus.returned
            : row['status'] == 'archived'
                ? ItemStatus.archived
                : ItemStatus.active,
        title: row['title'] as String,
        category: row['category'] as String,
        building: row['building'] as String,
        spot: (row['location_detail'] as String?) ?? 'General area',
        timeAgo: _formatRelative(row['created_at'] as String?),
        description: (row['description'] as String?) ?? '',
        photoPath: photos.isNotEmpty ? photos.first as String : null,
        posterId: row['poster_id'] as String,
        posterName: (row['poster_name'] as String?) ?? 'Campus Member',
        posterRole: parseRole(row['poster_role'] as String?),
        verificationQuestion: row['verification_question'] as String?,
        heldBySecurity: (row['held_by_security'] as bool?) ?? false,
        securityRef: row['security_reference_code'] as String?,
      );
    }).toList();
  }

  static Future<CampusItem?> createItem({
    required AppUser user,
    required PostType type,
    required String title,
    required String category,
    required String building,
    required String spot,
    required String description,
    String? photoPath,
    String? verificationQuestion,
    bool heldBySecurity = false,
  }) async {
    final c = client;
    if (c == null) return null;

    String? uploadedUrl;
    if (photoPath != null && photoPath.isNotEmpty) {
      uploadedUrl = await uploadItemPhoto(photoPath);
    }

    final isSecHold = heldBySecurity && user.role == UserRole.security;
    final refCode = isSecHold
        ? 'SEC-${1050 + (DateTime.now().millisecond % 890)}'
        : '';

    final inserted = await c
        .from('items')
        .insert({
          'poster_id': user.id,
          'poster_name': user.name,
          'poster_role': user.role.name,
          'post_type': type.name,
          'status': 'active',
          'title': title.trim(),
          'category': category,
          'building': building,
          'location_detail': spot.trim().isEmpty ? 'General area' : spot.trim(),
          'description': description.trim(),
          'photo_urls': uploadedUrl != null ? [uploadedUrl] : <String>[],
          'verification_question':
              type == PostType.found ? (verificationQuestion?.trim() ?? '') : '',
          'held_by_security': isSecHold,
          'security_reference_code': refCode,
        })
        .select()
        .single();

    return CampusItem(
      id: inserted['id'] as String,
      type: type,
      status: ItemStatus.active,
      title: inserted['title'] as String,
      category: inserted['category'] as String,
      building: inserted['building'] as String,
      spot: inserted['location_detail'] as String,
      timeAgo: 'Just now',
      description: inserted['description'] as String,
      photoPath: uploadedUrl,
      posterId: user.id,
      posterName: user.name,
      posterRole: user.role,
      verificationQuestion: inserted['verification_question'] as String?,
      heldBySecurity: isSecHold,
      securityRef: refCode.isEmpty ? null : refCode,
    );
  }

  static Future<void> markItemReturned(String itemId) async {
    final c = client;
    if (c == null) return;
    await c.from('items').update({'status': 'returned'}).eq('id', itemId);
  }

  static Future<void> markHeldBySecurity(String itemId, String refCode) async {
    final c = client;
    if (c == null) return;
    await c.from('items').update({
      'held_by_security': true,
      'security_reference_code': refCode,
    }).eq('id', itemId);
  }

  static Future<List<ChatThread>> fetchConversations(String currentUserId) async {
    final c = client;
    if (c == null) return [];

    final convRows = await c
        .from('conversations')
        .select('id, item_id, poster_id, claimant_id, verification_question, verification_answer')
        .order('last_message_at', ascending: false);

    final threads = <ChatThread>[];
    for (final raw in (convRows as List<dynamic>)) {
      final conv = raw as Map<String, dynamic>;
      final convId = conv['id'] as String;
      final peerId = conv['poster_id'] == currentUserId
          ? conv['claimant_id'] as String
          : conv['poster_id'] as String;

      final peer = await c
          .from('user_profiles')
          .select('display_name, role')
          .eq('id', peerId)
          .maybeSingle();

      final msgRows = await c
          .from('messages')
          .select('id, sender_id, body, created_at')
          .eq('conversation_id', convId)
          .order('created_at', ascending: true);

      final messages = (msgRows as List<dynamic>).map((mRaw) {
        final m = mRaw as Map<String, dynamic>;
        return ChatMessage(
          id: m['id'] as String,
          isMine: m['sender_id'] == currentUserId,
          text: m['body'] as String,
          timeLabel: _formatRelative(m['created_at'] as String?),
        );
      }).toList();

      threads.add(
        ChatThread(
          id: convId,
          itemId: conv['item_id'] as String,
          peerName: (peer?['display_name'] as String?) ?? 'Campus Member',
          peerRole: parseRole(peer?['role'] as String?),
          verificationQuestion:
              (conv['verification_question'] as String?) ?? '',
          verificationAnswer: (conv['verification_answer'] as String?) ?? '',
          unreadCount: 0,
          messages: messages,
        ),
      );
    }
    return threads;
  }

  static Future<String?> openOrCreateConversation({
    required CampusItem item,
    required String claimantId,
    required String verificationAnswer,
  }) async {
    final c = client;
    if (c == null) return null;

    final existing = await c
        .from('conversations')
        .select('id')
        .eq('item_id', item.id)
        .eq('claimant_id', claimantId)
        .maybeSingle();

    if (existing != null) return existing['id'] as String;

    final inserted = await c
        .from('conversations')
        .insert({
          'item_id': item.id,
          'poster_id': item.posterId,
          'claimant_id': claimantId,
          'verification_question':
              item.verificationQuestion ?? 'Ownership / Discovery Note',
          'verification_answer': verificationAnswer.trim(),
        })
        .select('id')
        .single();

    final convId = inserted['id'] as String;
    await sendMessage(
      conversationId: convId,
      senderId: claimantId,
      body:
          'Verification note: "${verificationAnswer.trim()}". Could we arrange a return?',
    );
    return convId;
  }

  static Future<void> sendMessage({
    required String conversationId,
    required String senderId,
    required String body,
  }) async {
    final c = client;
    if (c == null) return;
    await c.from('messages').insert({
      'conversation_id': conversationId,
      'sender_id': senderId,
      'body': body.trim(),
    });
  }

  static Future<void> submitReport({
    required String itemId,
    required AppUser reporter,
    required String reason,
  }) async {
    final c = client;
    if (c == null) return;
    await c.from('reports').insert({
      'item_id': itemId,
      'reporter_id': reporter.id,
      'reporter_name': reporter.name,
      'reason': reason,
    });
  }

  static Future<List<ModerationReport>> fetchReports() async {
    final c = client;
    if (c == null) return [];
    final rows = await c
        .from('reports')
        .select()
        .order('created_at', ascending: false);

    return (rows as List<dynamic>).map((raw) {
      final r = raw as Map<String, dynamic>;
      return ModerationReport(
        id: r['id'] as String,
        itemId: r['item_id'] as String,
        reason: r['reason'] as String,
        reporterName: (r['reporter_name'] as String?) ?? 'Campus Member',
        timeAgo: _formatRelative(r['created_at'] as String?),
        status: r['status'] as String,
      );
    }).toList();
  }

  static Future<void> resolveReport({
    required String reportId,
    required String itemId,
    required bool archiveItem,
  }) async {
    final c = client;
    if (c == null) return;
    await c
        .from('reports')
        .update({'status': archiveItem ? 'archived' : 'dismissed'})
        .eq('id', reportId);
    if (archiveItem) {
      await c.from('items').update({'status': 'archived'}).eq('id', itemId);
    }
  }

  static String _formatRelative(String? iso) {
    if (iso == null) return 'Just now';
    final dt = DateTime.tryParse(iso)?.toLocal();
    if (dt == null) return 'Just now';
    final diff = DateTime.now().difference(dt);
    if (diff.inMinutes < 1) return 'Just now';
    if (diff.inMinutes < 60) return '${diff.inMinutes}m ago';
    if (diff.inHours < 24) return '${diff.inHours}h ago';
    return '${diff.inDays}d ago';
  }
}
