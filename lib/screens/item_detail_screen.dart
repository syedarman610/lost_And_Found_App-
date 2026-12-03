import 'package:flutter/material.dart';
import '../data/campus_state.dart';
import '../models/models.dart';
import '../theme/app_theme.dart';
import '../widgets/common_widgets.dart';
import 'messaging_screens.dart';

class ItemDetailScreen extends StatelessWidget {
  final String itemId;

  const ItemDetailScreen({super.key, required this.itemId});

  void _openVerificationModal(BuildContext context, CampusItem item) {
    final state = CampusStateScope.of(context);
    final existing = state.chatByItemId(item.id);
    if (existing != null) {
      Navigator.push(
        context,
        MaterialPageRoute(builder: (_) => ChatScreen(chatId: existing.id)),
      );
      return;
    }

    final answerController = TextEditingController();
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) {
        return Padding(
          padding: EdgeInsets.fromLTRB(
            18,
            18,
            18,
            24 + MediaQuery.of(ctx).viewInsets.bottom,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text(
                'Verify Ownership',
                style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.w700,
                  color: AppColors.navy,
                ),
              ),
              const SizedBox(height: 6),
              const Text(
                'Your answer is shared privately with the poster in your 1-on-1 chat.',
                style: TextStyle(fontSize: 13, color: AppColors.textSecondary),
              ),
              const SizedBox(height: 12),
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: AppColors.navyTint,
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Text(
                  item.verificationQuestion ??
                      'Briefly describe where you lost or found this item.',
                  style: const TextStyle(
                    fontSize: 13.5,
                    fontWeight: FontWeight.w600,
                    color: AppColors.navy,
                  ),
                ),
              ),
              const SizedBox(height: 12),
              TextField(
                controller: answerController,
                maxLines: 3,
                decoration: const InputDecoration(
                  labelText: 'Your Answer',
                  hintText: 'Describe the identifying detail clearly...',
                ),
              ),
              const SizedBox(height: 14),
              ElevatedButton(
                onPressed: () {
                  if (answerController.text.trim().isEmpty) return;
                  final thread = state.openOrCreateChat(
                    item: item,
                    verificationAnswer: answerController.text,
                  );
                  Navigator.pop(ctx);
                  Navigator.push(
                    context,
                    MaterialPageRoute(
                      builder: (_) => ChatScreen(chatId: thread.id),
                    ),
                  );
                },
                child: const Text('Send & Open Chat'),
              ),
            ],
          ),
        );
      },
    );
  }

  void _openReportSheet(BuildContext context, CampusItem item) {
    var reason = 'Exposed ID / sensitive number';
    showModalBottomSheet<void>(
      context: context,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) {
        return StatefulBuilder(
          builder: (ctx, setSheetState) {
            return Padding(
              padding: const EdgeInsets.all(18),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Report Post to Campus Security',
                    style: TextStyle(
                      fontSize: 17,
                      fontWeight: FontWeight.w700,
                      color: AppColors.navy,
                    ),
                  ),
                  const SizedBox(height: 12),
                  DropdownButtonFormField<String>(
                    initialValue: reason,
                    items: const [
                      DropdownMenuItem(
                        value: 'Exposed ID / sensitive number',
                        child: Text('Exposed ID / sensitive number'),
                      ),
                      DropdownMenuItem(
                        value: 'Spam or duplicate listing',
                        child: Text('Spam or duplicate listing'),
                      ),
                      DropdownMenuItem(
                        value: 'Wrong campus location',
                        child: Text('Wrong campus location'),
                      ),
                      DropdownMenuItem(
                        value: 'Inappropriate content',
                        child: Text('Inappropriate content'),
                      ),
                    ],
                    onChanged: (v) {
                      if (v != null) setSheetState(() => reason = v);
                    },
                  ),
                  const SizedBox(height: 16),
                  ElevatedButton(
                    style: ElevatedButton.styleFrom(
                      backgroundColor: AppColors.navy,
                      foregroundColor: Colors.white,
                    ),
                    onPressed: () {
                      CampusStateScope.of(context)
                          .submitReport(itemId: item.id, reason: reason);
                      Navigator.pop(ctx);
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(
                          content: Text('Report sent to Campus Security queue'),
                        ),
                      );
                    },
                    child: const Text('Submit Report'),
                  ),
                ],
              ),
            );
          },
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final state = CampusStateScope.of(context);
    final item = state.itemById(itemId);
    if (item == null) {
      return const Scaffold(body: Center(child: Text('Item not found')));
    }

    final isOwner = item.posterId == state.currentUser.id;
    final isSec = state.currentUser.role == UserRole.security;

    return Scaffold(
      appBar: AppBar(
        backgroundColor: AppColors.surface,
        foregroundColor: AppColors.textPrimary,
        title: const Text(
          'Item Details',
          style: TextStyle(color: AppColors.textPrimary),
        ),
        actions: [
          IconButton(
            onPressed: () => _openReportSheet(context, item),
            icon: const Icon(Icons.flag_outlined),
            tooltip: 'Report post',
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Container(
            height: 200,
            decoration: BoxDecoration(
              color: AppColors.navyTint,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: AppColors.border),
            ),
            child: const Center(
              child: Icon(
                Icons.inventory_2_outlined,
                size: 54,
                color: AppColors.navy,
              ),
            ),
          ),
          const SizedBox(height: 14),
          Wrap(
            spacing: 8,
            children: [
              StatusBadge.forItem(item),
              if (item.heldBySecurity)
                StatusBadge(
                  label:
                      'Held at Security Desk${item.securityRef != null ? ' · ${item.securityRef}' : ''}',
                  fg: AppColors.securityFg,
                  bg: AppColors.securityBg,
                ),
            ],
          ),
          const SizedBox(height: 8),
          Text(
            item.title,
            style: const TextStyle(
              fontSize: 20,
              fontWeight: FontWeight.w700,
              color: AppColors.textPrimary,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            '${item.category} · Posted ${item.timeAgo}',
            style: const TextStyle(
              fontSize: 12.5,
              color: AppColors.textSecondary,
            ),
          ),
          if (item.heldBySecurity) ...[
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: AppColors.navyTint,
                borderRadius: BorderRadius.circular(12),
              ),
              child: Text(
                'Campus Security Custody: Bring student/faculty ID to Campus Security Office (7am–10pm). Ref: ${item.securityRef ?? 'SEC-DESK'}.',
                style: const TextStyle(fontSize: 12.5, color: AppColors.navy),
              ),
            ),
          ],
          const SizedBox(height: 14),
          _infoCard(
            title: 'Campus Location',
            primary: item.building,
            secondary: item.spot,
          ),
          const SizedBox(height: 12),
          _infoCard(
            title: 'Description',
            primary: item.description,
          ),
          const SizedBox(height: 12),
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: AppColors.surface,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: AppColors.border),
            ),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'Posted by',
                      style: TextStyle(
                        fontSize: 12,
                        color: AppColors.textSecondary,
                      ),
                    ),
                    Text(
                      '${item.posterName} · ${item.posterRole.label}',
                      style: const TextStyle(
                        fontSize: 14,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ),
                if (isSec && !item.heldBySecurity && item.status == ItemStatus.active)
                  OutlinedButton(
                    style: OutlinedButton.styleFrom(
                      minimumSize: const Size(110, 38),
                    ),
                    onPressed: () => state.markHeldBySecurity(item.id),
                    child: const Text('Mark Held'),
                  ),
              ],
            ),
          ),
        ],
      ),
      bottomNavigationBar: SafeArea(
        child: Container(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 14),
          decoration: const BoxDecoration(
            color: AppColors.surface,
            border: Border(top: BorderSide(color: AppColors.border)),
          ),
          child: item.status == ItemStatus.returned
              ? OutlinedButton(
                  onPressed: null,
                  child: const Text('This item has been returned'),
                )
              : (isOwner || (isSec && item.heldBySecurity))
                  ? ElevatedButton(
                      onPressed: () => state.markItemReturned(item.id),
                      child: const Text('Mark as Returned'),
                    )
                  : ElevatedButton(
                      onPressed: () => _openVerificationModal(context, item),
                      child: Text(
                        item.type == PostType.found
                            ? 'Claim & Verify Ownership'
                            : 'I Found This — Message Poster',
                      ),
                    ),
        ),
      ),
    );
  }

  Widget _infoCard({
    required String title,
    required String primary,
    String? secondary,
  }) {
    return Container(
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: AppColors.surface,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: AppColors.border),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            title,
            style: const TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w600,
              color: AppColors.textSecondary,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            primary,
            style: const TextStyle(
              fontSize: 14.5,
              fontWeight: FontWeight.w600,
              color: AppColors.textPrimary,
            ),
          ),
          if (secondary != null) ...[
            const SizedBox(height: 2),
            Text(
              secondary,
              style: const TextStyle(
                fontSize: 13,
                color: AppColors.textSecondary,
              ),
            ),
          ],
        ],
      ),
    );
  }
}
