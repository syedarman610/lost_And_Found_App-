import 'package:flutter/material.dart';
import '../models/models.dart';
import '../services/supabase_service.dart';

class CampusState extends ChangeNotifier {
  static const List<String> categories = [
    'Electronics',
    'Keys & IDs',
    'Bags & Clothing',
    'Books & Notes',
    'Accessories',
    'Other',
  ];

  static const List<String> buildings = [
    'CSIT Department',
    'Electrical Department',
    'Cafeteria',
    'Mechanical Department',
    'UET Mosque',
    'Parking',
    'Civil Department',
    'Computer System Department',
    'CMS',
  ];

  AppUser currentUser = const AppUser(
    id: 'u_maya',
    name: 'Maya Chen',
    email: 'maya.chen@university.edu',
    role: UserRole.student,
    department: 'Computer Science · 2027',
  );

  final List<CampusItem> _items = [
    const CampusItem(
      id: 'item_1',
      type: PostType.found,
      status: ItemStatus.active,
      title: 'Matte Black Wireless Headphones',
      category: 'Electronics',
      building: 'CSIT Department',
      spot: '2nd floor study table near south windows',
      timeAgo: '24m ago',
      description:
          'Found resting beside a blue spiral notebook after the 2 PM rush. Left untouched for 20 minutes before picking up for safekeeping.',
      posterId: 'u_alex',
      posterName: 'Alex Rivera',
      posterRole: UserRole.student,
      verificationQuestion:
          'What course name is written on the notebook sitting next to it?',
    ),
    const CampusItem(
      id: 'item_2',
      type: PostType.found,
      status: ItemStatus.active,
      title: 'Navy Keys & Campus Lanyard (Room G104)',
      category: 'Keys & IDs',
      building: 'Parking',
      spot: 'Found near main bike & car parking walkway, handed to Security Desk',
      timeAgo: '1h ago',
      description:
          'Set of brass and silver keys with a small black bottle opener and brass tag. Locked safely at the Campus Security front counter.',
      posterId: 'u_ramirez',
      posterName: 'Officer Ramirez',
      posterRole: UserRole.security,
      verificationQuestion:
          'What university name is printed along the navy lanyard strap?',
      heldBySecurity: true,
      securityRef: 'SEC-1048',
    ),
    const CampusItem(
      id: 'item_3',
      type: PostType.lost,
      status: ItemStatus.active,
      title: 'Navy Insulated Water Bottle (Mountain Sticker)',
      category: 'Accessories',
      building: 'Electrical Department',
      spot: 'Lecture Room 204, front row desk',
      timeAgo: '3h ago',
      description:
          'Left behind after afternoon lecture. Has a small white geometric mountain sticker near the base.',
      posterId: 'u_maya',
      posterName: 'Maya Chen',
      posterRole: UserRole.student,
    ),
    const CampusItem(
      id: 'item_4',
      type: PostType.found,
      status: ItemStatus.active,
      title: 'Olive Canvas Commuter Backpack',
      category: 'Bags & Clothing',
      building: 'Cafeteria',
      spot: 'Seating area near espresso counter',
      timeAgo: '5h ago',
      description:
          'Olive waxed canvas backpack with brown leather straps. Handed to Dr. Patel near the Cafeteria faculty table.',
      posterId: 'u_patel',
      posterName: 'Dr. Priya Patel',
      posterRole: UserRole.faculty,
      verificationQuestion: 'Name one item inside the zippered front pocket.',
    ),
    const CampusItem(
      id: 'item_5',
      type: PostType.lost,
      status: ItemStatus.returned,
      title: 'TI-84 Plus CE Graphing Calculator',
      category: 'Electronics',
      building: 'Mechanical Department',
      spot: 'Room 112 lab bench',
      timeAgo: '2d ago',
      description:
          'Black protective slide cover with initials carved lightly on back.',
      posterId: 'u_maya',
      posterName: 'Maya Chen',
      posterRole: UserRole.student,
    ),
  ];

  final List<ChatThread> _chats = [
    const ChatThread(
      id: 'chat_1',
      itemId: 'item_1',
      peerName: 'Alex Rivera',
      peerRole: UserRole.student,
      verificationQuestion:
          'What course name is written on the notebook sitting next to it?',
      verificationAnswer:
          'BIOL 101 Notes — my roommate was studying next to me.',
      unreadCount: 1,
      messages: [
        ChatMessage(
          id: 'm1',
          isMine: false,
          text:
              'Thanks for answering! That matches the BIOL 101 notebook right next to them.',
          timeLabel: '2:18 PM',
        ),
        ChatMessage(
          id: 'm2',
          isMine: true,
          text: 'Awesome, thank you! Where works best to pick them up?',
          timeLabel: '2:20 PM',
        ),
        ChatMessage(
          id: 'm3',
          isMine: false,
          text:
              'I am outside the CSIT Department office for the next 30 minutes.',
          timeLabel: '2:21 PM',
        ),
      ],
    ),
  ];

  final List<ModerationReport> _reports = [
    const ModerationReport(
      id: 'rep_1',
      itemId: 'item_4',
      reason: 'Wrong campus location',
      reporterName: 'Jordan Lee',
      timeAgo: '35m ago',
      status: 'pending',
    ),
  ];

  List<CampusItem> get items => List.unmodifiable(_items);
  List<ChatThread> get chats => List.unmodifiable(_chats);
  List<ModerationReport> get reports => List.unmodifiable(_reports);

  int get totalUnreadMessages =>
      _chats.fold(0, (sum, c) => sum + c.unreadCount);

  int get pendingReportCount =>
      _reports.where((r) => r.status == 'pending').length;

  CampusItem? itemById(String id) {
    for (final item in _items) {
      if (item.id == id) return item;
    }
    return null;
  }

  ChatThread? chatByItemId(String itemId) {
    for (final chat in _chats) {
      if (chat.itemId == itemId) return chat;
    }
    return null;
  }

  ChatThread? chatById(String chatId) {
    for (final chat in _chats) {
      if (chat.id == chatId) return chat;
    }
    return null;
  }

  void switchRole(UserRole role) {
    switch (role) {
      case UserRole.student:
        currentUser = const AppUser(
          id: 'u_maya',
          name: 'Maya Chen',
          email: 'maya.chen@university.edu',
          role: UserRole.student,
          department: 'Computer Science · 2027',
        );
        break;
      case UserRole.faculty:
        currentUser = const AppUser(
          id: 'u_patel',
          name: 'Dr. Priya Patel',
          email: 'prof.patel@university.edu',
          role: UserRole.faculty,
          department: 'Chemistry Department',
        );
        break;
      case UserRole.security:
        currentUser = const AppUser(
          id: 'u_ramirez',
          name: 'Officer Ramirez',
          email: 'security@university.edu',
          role: UserRole.security,
          department: 'Campus Safety & Lost Desk',
        );
        break;
    }
    notifyListeners();
  }

  void signInWithEmail(String email) {
    final lower = email.trim().toLowerCase();
    if (lower.contains('security')) {
      switchRole(UserRole.security);
    } else if (lower.contains('prof') || lower.contains('faculty')) {
      switchRole(UserRole.faculty);
    } else {
      currentUser = AppUser(
        id: 'u_maya',
        name: 'Maya Chen',
        email: lower.isEmpty ? 'maya.chen@university.edu' : lower,
        role: UserRole.student,
        department: 'Computer Science · 2027',
      );
      notifyListeners();
    }
  }

  Future<void> bootstrapFromSupabase() async {
    if (!SupabaseService.isConfigured) return;
    final profile = await SupabaseService.fetchCurrentUser();
    if (profile != null) {
      currentUser = profile;
      await refreshAllFromSupabase();
    }
  }

  Future<void> refreshAllFromSupabase() async {
    if (!SupabaseService.isConfigured) return;
    final remoteItems = await SupabaseService.fetchItems();
    _items
      ..clear()
      ..addAll(remoteItems);

    final remoteChats = await SupabaseService.fetchConversations(currentUser.id);
    _chats
      ..clear()
      ..addAll(remoteChats);

    if (currentUser.role == UserRole.security) {
      final remoteReports = await SupabaseService.fetchReports();
      _reports
        ..clear()
        ..addAll(remoteReports);
    }
    notifyListeners();
  }

  Future<void> sendOtpAsync(String email) async {
    signInWithEmail(email);
    if (SupabaseService.isConfigured) {
      await SupabaseService.sendEmailOtp(email);
    }
  }

  Future<void> verifyOtpAsync(String email, String code) async {
    if (!SupabaseService.isConfigured) return;
    await SupabaseService.verifyEmailOtp(email, code);
    await bootstrapFromSupabase();
  }

  Future<void> updateProfileAsync({
    required String name,
    required UserRole role,
    required String department,
  }) async {
    final effectiveRole =
        currentUser.role == UserRole.security ? UserRole.security : role;
    updateProfile(
      name: name,
      role: effectiveRole,
      department: department,
    );
    if (SupabaseService.isConfigured) {
      await SupabaseService.updateProfile(
        name: name,
        role: effectiveRole,
        department: department,
      );
    }
  }

  void updateProfile({
    required String name,
    required UserRole role,
    required String department,
  }) {
    currentUser = currentUser.copyWith(
      name: name.trim().isEmpty ? currentUser.name : name.trim(),
      role: role,
      department: department.trim().isEmpty
          ? currentUser.department
          : department.trim(),
    );
    notifyListeners();
  }

  CampusItem publishItem({
    required PostType type,
    required String title,
    required String category,
    required String building,
    required String spot,
    required String description,
    String? photoPath,
    String? verificationQuestion,
    bool heldBySecurity = false,
  }) {
    final isSecHold =
        heldBySecurity && currentUser.role == UserRole.security;
    final item = CampusItem(
      id: 'item_${DateTime.now().millisecondsSinceEpoch}',
      type: type,
      status: ItemStatus.active,
      title: title.trim(),
      category: category,
      building: building,
      spot: spot.trim().isEmpty ? 'General area' : spot.trim(),
      timeAgo: 'Just now',
      description: description.trim().isEmpty
          ? 'Posted via CampusFind mobile app.'
          : description.trim(),
      photoPath: photoPath,
      posterId: currentUser.id,
      posterName: currentUser.name,
      posterRole: currentUser.role,
      verificationQuestion:
          type == PostType.found &&
                  (verificationQuestion?.trim().isNotEmpty ?? false)
              ? verificationQuestion!.trim()
              : null,
      heldBySecurity: isSecHold,
      securityRef: isSecHold
          ? 'SEC-${1050 + (_items.length * 7)}'
          : null,
    );
    _items.insert(0, item);
    notifyListeners();
    if (SupabaseService.isConfigured) {
      SupabaseService.createItem(
        user: currentUser,
        type: type,
        title: title,
        category: category,
        building: building,
        spot: spot,
        description: description,
        photoPath: photoPath,
        verificationQuestion: verificationQuestion,
        heldBySecurity: heldBySecurity,
      ).then((remote) {
        if (remote != null) {
          refreshAllFromSupabase();
        }
      });
    }
    return item;
  }

  void markItemReturned(String itemId) {
    final idx = _items.indexWhere((i) => i.id == itemId);
    if (idx != -1) {
      _items[idx] = _items[idx].copyWith(status: ItemStatus.returned);
      notifyListeners();
      if (SupabaseService.isConfigured) {
        SupabaseService.markItemReturned(itemId);
      }
    }
  }

  void markHeldBySecurity(String itemId) {
    final idx = _items.indexWhere((i) => i.id == itemId);
    if (idx != -1) {
      final ref = _items[idx].securityRef ?? 'SEC-${1050 + idx * 11}';
      _items[idx] = _items[idx].copyWith(
        heldBySecurity: true,
        securityRef: ref,
      );
      notifyListeners();
      if (SupabaseService.isConfigured) {
        SupabaseService.markHeldBySecurity(itemId, ref);
      }
    }
  }

  ChatThread openOrCreateChat({
    required CampusItem item,
    required String verificationAnswer,
  }) {
    final existing = chatByItemId(item.id);
    if (existing != null) return existing;

    final thread = ChatThread(
      id: 'chat_${DateTime.now().millisecondsSinceEpoch}',
      itemId: item.id,
      peerName: item.posterName,
      peerRole: item.posterRole,
      verificationQuestion:
          item.verificationQuestion ?? 'Ownership / Discovery Note',
      verificationAnswer: verificationAnswer.trim(),
      unreadCount: 0,
      messages: [
        ChatMessage(
          id: 'm_${DateTime.now().millisecondsSinceEpoch}',
          isMine: true,
          text:
              'Verification note: "${verificationAnswer.trim()}". Could we arrange a return?',
          timeLabel: 'Now',
        ),
      ],
    );
    _chats.insert(0, thread);
    notifyListeners();
    if (SupabaseService.isConfigured) {
      SupabaseService.openOrCreateConversation(
        item: item,
        claimantId: currentUser.id,
        verificationAnswer: verificationAnswer,
      ).then((_) => refreshAllFromSupabase());
    }
    return thread;
  }

  void markChatRead(String chatId) {
    final idx = _chats.indexWhere((c) => c.id == chatId);
    if (idx != -1 && _chats[idx].unreadCount > 0) {
      _chats[idx] = _chats[idx].copyWith(unreadCount: 0);
      notifyListeners();
    }
  }

  void sendMessage(String chatId, String text) {
    final trimmed = text.trim();
    if (trimmed.isEmpty) return;
    final idx = _chats.indexWhere((c) => c.id == chatId);
    if (idx == -1) return;
    final updated = List<ChatMessage>.from(_chats[idx].messages)
      ..add(
        ChatMessage(
          id: 'm_${DateTime.now().millisecondsSinceEpoch}',
          isMine: true,
          text: trimmed,
          timeLabel: 'Now',
        ),
      );
    _chats[idx] = _chats[idx].copyWith(messages: updated);
    notifyListeners();
    if (SupabaseService.isConfigured) {
      SupabaseService.sendMessage(
        conversationId: chatId,
        senderId: currentUser.id,
        body: trimmed,
      );
    }
  }

  void submitReport({required String itemId, required String reason}) {
    _reports.insert(
      0,
      ModerationReport(
        id: 'rep_${DateTime.now().millisecondsSinceEpoch}',
        itemId: itemId,
        reason: reason,
        reporterName: currentUser.name,
        timeAgo: 'Just now',
        status: 'pending',
      ),
    );
    notifyListeners();
    if (SupabaseService.isConfigured) {
      SupabaseService.submitReport(
        itemId: itemId,
        reporter: currentUser,
        reason: reason,
      );
    }
  }

  void resolveReport({required String reportId, required bool archiveItem}) {
    final idx = _reports.indexWhere((r) => r.id == reportId);
    if (idx == -1) return;
    final report = _reports[idx];
    _reports[idx] =
        report.copyWith(status: archiveItem ? 'archived' : 'dismissed');
    if (archiveItem) {
      final itemIdx = _items.indexWhere((i) => i.id == report.itemId);
      if (itemIdx != -1) {
        _items[itemIdx] = _items[itemIdx].copyWith(status: ItemStatus.archived);
      }
    }
    notifyListeners();
    if (SupabaseService.isConfigured) {
      SupabaseService.resolveReport(
        reportId: reportId,
        itemId: report.itemId,
        archiveItem: archiveItem,
      );
    }
  }
}

class CampusStateScope extends InheritedNotifier<CampusState> {
  const CampusStateScope({
    super.key,
    required CampusState state,
    required super.child,
  }) : super(notifier: state);

  static CampusState of(BuildContext context) {
    final scope =
        context.dependOnInheritedWidgetOfExactType<CampusStateScope>();
    assert(scope != null, 'CampusStateScope not found in widget tree.');
    return scope!.notifier!;
  }
}
