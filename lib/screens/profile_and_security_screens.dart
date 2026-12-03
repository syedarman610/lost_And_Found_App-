import 'package:flutter/material.dart';
import '../data/campus_state.dart';
import '../models/models.dart';
import '../theme/app_theme.dart';
import '../widgets/common_widgets.dart';
import 'auth_screens.dart';
import 'item_detail_screen.dart';

class ProfileScreen extends StatelessWidget {
  const ProfileScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final state = CampusStateScope.of(context);
    final user = state.currentUser;
    final myItems =
        state.items.where((i) => i.posterId == user.id).toList();

    return Scaffold(
      appBar: AppBar(
        title: const Text('Profile & My Posts'),
        actions: [
          TextButton(
            onPressed: () {
              Navigator.pushAndRemoveUntil(
                context,
                MaterialPageRoute(builder: (_) => const LoginScreen()),
                (_) => false,
              );
            },
            child: const Text(
              'Sign Out',
              style: TextStyle(color: Colors.white),
            ),
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Container(
            padding: const EdgeInsets.all(18),
            decoration: BoxDecoration(
              color: AppColors.navy,
              borderRadius: BorderRadius.circular(18),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  user.name,
                  style: const TextStyle(
                    fontSize: 18,
                    fontWeight: FontWeight.w700,
                    color: Colors.white,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  '${user.role.label} · ${user.department}',
                  style: const TextStyle(
                    fontSize: 13,
                    color: Color(0xFFCBD5E1),
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  user.email,
                  style: const TextStyle(
                    fontSize: 12,
                    color: Color(0xFF94A3B8),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),
          if (user.role == UserRole.security)
            ElevatedButton(
              onPressed: () => Navigator.push(
                context,
                MaterialPageRoute(
                  builder: (_) => const SecurityDashboardScreen(),
                ),
              ),
              child: Text(
                'Open Security Staff Dashboard (${state.pendingReportCount} Pending)',
              ),
            )
          else
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: AppColors.navyTint,
                borderRadius: BorderRadius.circular(12),
              ),
              child: const Text(
                'Campus Security Lost & Found Desk is open daily 7am–10pm in the Campus Safety Building.',
                style: TextStyle(fontSize: 12.5, color: AppColors.navy),
              ),
            ),
          const SizedBox(height: 18),
          Text(
            'My Posted Items (${myItems.length})',
            style: const TextStyle(
              fontSize: 15,
              fontWeight: FontWeight.w700,
              color: AppColors.navy,
            ),
          ),
          const SizedBox(height: 10),
          if (myItems.isEmpty)
            const Text(
              "You haven't posted any items yet.",
              style: TextStyle(color: AppColors.textSecondary),
            )
          else
            ...myItems.map(
              (item) => Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: CampusItemCard(
                  item: item,
                  onTap: () => Navigator.push(
                    context,
                    MaterialPageRoute(
                      builder: (_) => ItemDetailScreen(itemId: item.id),
                    ),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class SecurityDashboardScreen extends StatefulWidget {
  const SecurityDashboardScreen({super.key});

  @override
  State<SecurityDashboardScreen> createState() =>
      _SecurityDashboardScreenState();
}

class _SecurityDashboardScreenState extends State<SecurityDashboardScreen> {
  int _tab = 0;
  final _titleController = TextEditingController();
  final _fromController = TextEditingController();
  final _vqController = TextEditingController();
  String _cat = CampusState.categories.first;

  @override
  void dispose() {
    _titleController.dispose();
    _fromController.dispose();
    _vqController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final state = CampusStateScope.of(context);
    final pendingReports =
        state.reports.where((r) => r.status == 'pending').toList();
    final heldItems = state.items
        .where((i) => i.heldBySecurity && i.status == ItemStatus.active)
        .toList();

    return Scaffold(
      appBar: AppBar(title: const Text('Security Staff Desk')),
      body: Column(
        children: [
          Container(
            color: AppColors.surface,
            padding: const EdgeInsets.all(12),
            child: SegmentedButton<int>(
              segments: const [
                ButtonSegment(value: 0, label: Text('Log Drop-Off')),
                ButtonSegment(value: 1, label: Text('Moderation')),
                ButtonSegment(value: 2, label: Text('Desk Held')),
              ],
              selected: {_tab},
              onSelectionChanged: (s) => setState(() => _tab = s.first),
            ),
          ),
          const Divider(height: 1, color: AppColors.border),
          Expanded(
            child: _tab == 0
                ? ListView(
                    padding: const EdgeInsets.all(16),
                    children: [
                      const Text(
                        'Log Walk-In Desk Drop-Off',
                        style: TextStyle(
                          fontSize: 16,
                          fontWeight: FontWeight.w700,
                          color: AppColors.navy,
                        ),
                      ),
                      const SizedBox(height: 12),
                      TextField(
                        controller: _titleController,
                        decoration: const InputDecoration(
                          labelText: 'Item Title',
                          hintText: 'e.g., Silver MacBook Charger',
                        ),
                      ),
                      const SizedBox(height: 12),
                      DropdownButtonFormField<String>(
                        initialValue: _cat,
                        decoration:
                            const InputDecoration(labelText: 'Category'),
                        items: CampusState.categories
                            .map((c) =>
                                DropdownMenuItem(value: c, child: Text(c)))
                            .toList(),
                        onChanged: (v) {
                          if (v != null) setState(() => _cat = v);
                        },
                      ),
                      const SizedBox(height: 12),
                      TextField(
                        controller: _fromController,
                        decoration: const InputDecoration(
                          labelText: 'Turned In From',
                          hintText: 'e.g., Dining Commons front desk',
                        ),
                      ),
                      const SizedBox(height: 12),
                      TextField(
                        controller: _vqController,
                        decoration: const InputDecoration(
                          labelText: 'Verification Question',
                        ),
                      ),
                      const SizedBox(height: 18),
                      ElevatedButton(
                        onPressed: () {
                          if (_titleController.text.trim().isEmpty) return;
                          state.publishItem(
                            type: PostType.found,
                            title: _titleController.text,
                            category: _cat,
                            building: 'CMS',
                            spot: _fromController.text,
                            description:
                                'Logged directly at Campus Security Lost & Found desk.',
                            verificationQuestion: _vqController.text,
                            heldBySecurity: true,
                          );
                          _titleController.clear();
                          _fromController.clear();
                          _vqController.clear();
                          setState(() => _tab = 2);
                        },
                        child: const Text('Publish & Assign SEC Ref'),
                      ),
                    ],
                  )
                : _tab == 1
                    ? (pendingReports.isEmpty
                        ? const Center(child: Text('Moderation queue is clear.'))
                        : ListView.separated(
                            padding: const EdgeInsets.all(16),
                            itemCount: pendingReports.length,
                            separatorBuilder: (_, __) =>
                                const SizedBox(height: 10),
                            itemBuilder: (_, idx) {
                              final r = pendingReports[idx];
                              final item = state.itemById(r.itemId);
                              return Container(
                                padding: const EdgeInsets.all(14),
                                decoration: BoxDecoration(
                                  color: AppColors.surface,
                                  borderRadius: BorderRadius.circular(16),
                                  border: Border.all(color: AppColors.border),
                                ),
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      'Flagged: ${r.reason}',
                                      style: const TextStyle(
                                        fontSize: 12,
                                        fontWeight: FontWeight.w600,
                                        color: AppColors.lostFg,
                                      ),
                                    ),
                                    const SizedBox(height: 4),
                                    Text(
                                      item?.title ?? 'Removed item',
                                      style: const TextStyle(
                                        fontSize: 15,
                                        fontWeight: FontWeight.w600,
                                      ),
                                    ),
                                    const SizedBox(height: 4),
                                    Text(
                                      'Reported by ${r.reporterName} · ${r.timeAgo}',
                                      style: const TextStyle(
                                        fontSize: 12,
                                        color: AppColors.textSecondary,
                                      ),
                                    ),
                                    const SizedBox(height: 10),
                                    Row(
                                      children: [
                                        Expanded(
                                          child: OutlinedButton(
                                            onPressed: () => state.resolveReport(
                                              reportId: r.id,
                                              archiveItem: false,
                                            ),
                                            child: const Text('Dismiss'),
                                          ),
                                        ),
                                        const SizedBox(width: 8),
                                        Expanded(
                                          child: OutlinedButton(
                                            onPressed: () => state.resolveReport(
                                              reportId: r.id,
                                              archiveItem: true,
                                            ),
                                            child: const Text('Archive Post'),
                                          ),
                                        ),
                                      ],
                                    ),
                                  ],
                                ),
                              );
                            },
                          ))
                    : ListView.separated(
                        padding: const EdgeInsets.all(16),
                        itemCount: heldItems.length,
                        separatorBuilder: (_, __) => const SizedBox(height: 10),
                        itemBuilder: (_, idx) {
                          final item = heldItems[idx];
                          return CampusItemCard(
                            item: item,
                            onTap: () => Navigator.push(
                              context,
                              MaterialPageRoute(
                                builder: (_) =>
                                    ItemDetailScreen(itemId: item.id),
                              ),
                            ),
                          );
                        },
                      ),
          ),
        ],
      ),
    );
  }
}
