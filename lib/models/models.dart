enum UserRole { student, faculty, security }

extension UserRoleLabel on UserRole {
  String get label {
    switch (this) {
      case UserRole.student:
        return 'Student';
      case UserRole.faculty:
        return 'Faculty';
      case UserRole.security:
        return 'Campus Security';
    }
  }
}

enum PostType { lost, found }

enum ItemStatus { active, returned, archived }

class AppUser {
  final String id;
  final String name;
  final String email;
  final UserRole role;
  final String department;

  const AppUser({
    required this.id,
    required this.name,
    required this.email,
    required this.role,
    required this.department,
  });

  AppUser copyWith({
    String? name,
    String? email,
    UserRole? role,
    String? department,
  }) {
    return AppUser(
      id: id,
      name: name ?? this.name,
      email: email ?? this.email,
      role: role ?? this.role,
      department: department ?? this.department,
    );
  }
}

class CampusItem {
  final String id;
  final PostType type;
  final ItemStatus status;
  final String title;
  final String category;
  final String building;
  final String spot;
  final String timeAgo;
  final String description;
  final String? photoPath;
  final String posterId;
  final String posterName;
  final UserRole posterRole;
  final String? verificationQuestion;
  final bool heldBySecurity;
  final String? securityRef;

  const CampusItem({
    required this.id,
    required this.type,
    required this.status,
    required this.title,
    required this.category,
    required this.building,
    required this.spot,
    required this.timeAgo,
    required this.description,
    this.photoPath,
    required this.posterId,
    required this.posterName,
    required this.posterRole,
    this.verificationQuestion,
    this.heldBySecurity = false,
    this.securityRef,
  });

  CampusItem copyWith({
    ItemStatus? status,
    bool? heldBySecurity,
    String? securityRef,
  }) {
    return CampusItem(
      id: id,
      type: type,
      status: status ?? this.status,
      title: title,
      category: category,
      building: building,
      spot: spot,
      timeAgo: timeAgo,
      description: description,
      photoPath: photoPath,
      posterId: posterId,
      posterName: posterName,
      posterRole: posterRole,
      verificationQuestion: verificationQuestion,
      heldBySecurity: heldBySecurity ?? this.heldBySecurity,
      securityRef: securityRef ?? this.securityRef,
    );
  }
}

class ChatMessage {
  final String id;
  final bool isMine;
  final String text;
  final String timeLabel;

  const ChatMessage({
    required this.id,
    required this.isMine,
    required this.text,
    required this.timeLabel,
  });
}

class ChatThread {
  final String id;
  final String itemId;
  final String peerName;
  final UserRole peerRole;
  final String verificationQuestion;
  final String verificationAnswer;
  final int unreadCount;
  final List<ChatMessage> messages;

  const ChatThread({
    required this.id,
    required this.itemId,
    required this.peerName,
    required this.peerRole,
    required this.verificationQuestion,
    required this.verificationAnswer,
    required this.unreadCount,
    required this.messages,
  });

  ChatThread copyWith({
    int? unreadCount,
    List<ChatMessage>? messages,
  }) {
    return ChatThread(
      id: id,
      itemId: itemId,
      peerName: peerName,
      peerRole: peerRole,
      verificationQuestion: verificationQuestion,
      verificationAnswer: verificationAnswer,
      unreadCount: unreadCount ?? this.unreadCount,
      messages: messages ?? this.messages,
    );
  }
}

class ModerationReport {
  final String id;
  final String itemId;
  final String reason;
  final String reporterName;
  final String timeAgo;
  final String status;

  const ModerationReport({
    required this.id,
    required this.itemId,
    required this.reason,
    required this.reporterName,
    required this.timeAgo,
    required this.status,
  });

  ModerationReport copyWith({String? status}) {
    return ModerationReport(
      id: id,
      itemId: itemId,
      reason: reason,
      reporterName: reporterName,
      timeAgo: timeAgo,
      status: status ?? this.status,
    );
  }
}
