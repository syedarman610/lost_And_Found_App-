import 'package:flutter/material.dart';
import '../data/campus_state.dart';
import '../models/models.dart';
import '../theme/app_theme.dart';
import '../widgets/common_widgets.dart';
import 'item_detail_screen.dart';

class FeedScreen extends StatefulWidget {
  const FeedScreen({super.key});

  @override
  State<FeedScreen> createState() => _FeedScreenState();
}

class _FeedScreenState extends State<FeedScreen> {
  String _typeFilter = 'all';
  String _buildingFilter = 'All';
  bool _securityOnly = false;

  @override
  Widget build(BuildContext context) {
    final state = CampusStateScope.of(context);
    final filtered = state.items.where((item) {
      if (item.status != ItemStatus.active) return false;
      if (_typeFilter == 'lost' && item.type != PostType.lost) return false;
      if (_typeFilter == 'found' && item.type != PostType.found) return false;
      if (_buildingFilter != 'All' && item.building != _buildingFilter) {
        return false;
      }
      if (_securityOnly && !item.heldBySecurity) return false;
      return true;
    }).toList();

    return Scaffold(
      appBar: AppBar(
        title: const Text('CampusFind'),
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: 12),
            child: TextButton(
              style: TextButton.styleFrom(
                backgroundColor: _securityOnly
                    ? AppColors.amber
                    : Colors.white.withValues(alpha: 0.14),
                foregroundColor:
                    _securityOnly ? AppColors.navyDark : Colors.white,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(10),
                ),
              ),
              onPressed: () => setState(() => _securityOnly = !_securityOnly),
              child: Text(
                _securityOnly ? 'Security Only ✓' : 'Security Desk',
                style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600),
              ),
            ),
          ),
        ],
      ),
      body: Column(
        children: [
          Container(
            color: AppColors.surface,
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 10),
            child: Column(
              children: [
                Container(
                  padding: const EdgeInsets.all(4),
                  decoration: BoxDecoration(
                    color: AppColors.navyTint,
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: Row(
                    children: [
                      _segButton('all', 'All'),
                      _segButton('lost', 'Lost'),
                      _segButton('found', 'Found'),
                    ],
                  ),
                ),
                const SizedBox(height: 10),
                SizedBox(
                  height: 36,
                  child: ListView(
                    scrollDirection: Axis.horizontal,
                    children: [
                      _bldgChip('All', 'All Buildings'),
                      ...CampusState.buildings.map((b) => _bldgChip(b, b)),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const Divider(height: 1, color: AppColors.border),
          Expanded(
            child: filtered.isEmpty
                ? Center(
                    child: Padding(
                      padding: const EdgeInsets.all(24),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          const Text(
                            'No active items match this filter.',
                            style: TextStyle(color: AppColors.textSecondary),
                          ),
                          const SizedBox(height: 12),
                          OutlinedButton(
                            onPressed: () => setState(() {
                              _typeFilter = 'all';
                              _buildingFilter = 'All';
                              _securityOnly = false;
                            }),
                            child: const Text('Clear Filters'),
                          ),
                        ],
                      ),
                    ),
                  )
                : ListView.separated(
                    padding: const EdgeInsets.all(16),
                    itemCount: filtered.length,
                    separatorBuilder: (_, __) => const SizedBox(height: 10),
                    itemBuilder: (_, idx) {
                      final item = filtered[idx];
                      return CampusItemCard(
                        item: item,
                        onTap: () => Navigator.push(
                          context,
                          MaterialPageRoute(
                            builder: (_) => ItemDetailScreen(itemId: item.id),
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

  Widget _segButton(String value, String label) {
    final active = _typeFilter == value;
    return Expanded(
      child: GestureDetector(
        onTap: () => setState(() => _typeFilter = value),
        child: Container(
          height: 38,
          alignment: Alignment.center,
          decoration: BoxDecoration(
            color: active ? AppColors.surface : Colors.transparent,
            borderRadius: BorderRadius.circular(9),
          ),
          child: Text(
            label,
            style: TextStyle(
              fontSize: 13,
              fontWeight: active ? FontWeight.w600 : FontWeight.w500,
              color: AppColors.navy,
            ),
          ),
        ),
      ),
    );
  }

  Widget _bldgChip(String value, String label) {
    final active = _buildingFilter == value;
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: ChoiceChip(
        label: Text(label),
        selected: active,
        selectedColor: AppColors.navy,
        backgroundColor: AppColors.surface,
        labelStyle: TextStyle(
          fontSize: 12,
          fontWeight: FontWeight.w500,
          color: active ? Colors.white : AppColors.textSecondary,
        ),
        side: BorderSide(color: active ? AppColors.navy : AppColors.border),
        onSelected: (_) => setState(() => _buildingFilter = value),
      ),
    );
  }
}
