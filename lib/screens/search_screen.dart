import 'package:flutter/material.dart';
import '../data/campus_state.dart';
import '../models/models.dart';
import '../theme/app_theme.dart';
import '../widgets/common_widgets.dart';
import 'item_detail_screen.dart';

class SearchScreen extends StatefulWidget {
  const SearchScreen({super.key});

  @override
  State<SearchScreen> createState() => _SearchScreenState();
}

class _SearchScreenState extends State<SearchScreen> {
  final _queryController = TextEditingController();
  String _type = 'all';
  String _category = 'All';
  String _building = 'All';
  bool _securityOnly = false;
  bool _includeReturned = false;

  @override
  void dispose() {
    _queryController.dispose();
    super.dispose();
  }

  int get _activeFilterCount {
    var count = 0;
    if (_type != 'all') count++;
    if (_category != 'All') count++;
    if (_building != 'All') count++;
    if (_securityOnly) count++;
    if (_includeReturned) count++;
    return count;
  }

  void _openFilterSheet() {
    var tempType = _type;
    var tempCat = _category;
    var tempBldg = _building;
    var tempSec = _securityOnly;
    var tempReturned = _includeReturned;

    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (ctx) {
        return StatefulBuilder(
          builder: (ctx, setSheetState) {
            return Padding(
              padding: EdgeInsets.fromLTRB(
                18,
                16,
                18,
                22 + MediaQuery.of(ctx).viewInsets.bottom,
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      const Text(
                        'Filter Items',
                        style: TextStyle(
                          fontSize: 17,
                          fontWeight: FontWeight.w700,
                          color: AppColors.navy,
                        ),
                      ),
                      TextButton(
                        onPressed: () => setSheetState(() {
                          tempType = 'all';
                          tempCat = 'All';
                          tempBldg = 'All';
                          tempSec = false;
                          tempReturned = false;
                        }),
                        child: const Text('Reset'),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  DropdownButtonFormField<String>(
                    initialValue: tempType,
                    decoration: const InputDecoration(labelText: 'Post Status'),
                    items: const [
                      DropdownMenuItem(value: 'all', child: Text('All')),
                      DropdownMenuItem(value: 'lost', child: Text('Lost Only')),
                      DropdownMenuItem(value: 'found', child: Text('Found Only')),
                    ],
                    onChanged: (v) {
                      if (v != null) setSheetState(() => tempType = v);
                    },
                  ),
                  const SizedBox(height: 12),
                  DropdownButtonFormField<String>(
                    initialValue: tempCat,
                    decoration: const InputDecoration(labelText: 'Category'),
                    items: ['All', ...CampusState.categories]
                        .map((c) => DropdownMenuItem(value: c, child: Text(c)))
                        .toList(),
                    onChanged: (v) {
                      if (v != null) setSheetState(() => tempCat = v);
                    },
                  ),
                  const SizedBox(height: 12),
                  DropdownButtonFormField<String>(
                    initialValue: tempBldg,
                    decoration:
                        const InputDecoration(labelText: 'Campus Building'),
                    items: ['All', ...CampusState.buildings]
                        .map((b) => DropdownMenuItem(value: b, child: Text(b)))
                        .toList(),
                    onChanged: (v) {
                      if (v != null) setSheetState(() => tempBldg = v);
                    },
                  ),
                  CheckboxListTile(
                    contentPadding: EdgeInsets.zero,
                    title: const Text('Held at Campus Security Desk only'),
                    value: tempSec,
                    onChanged: (v) => setSheetState(() => tempSec = v ?? false),
                  ),
                  CheckboxListTile(
                    contentPadding: EdgeInsets.zero,
                    title: const Text('Include Returned items'),
                    value: tempReturned,
                    onChanged: (v) =>
                        setSheetState(() => tempReturned = v ?? false),
                  ),
                  const SizedBox(height: 10),
                  ElevatedButton(
                    onPressed: () {
                      setState(() {
                        _type = tempType;
                        _category = tempCat;
                        _building = tempBldg;
                        _securityOnly = tempSec;
                        _includeReturned = tempReturned;
                      });
                      Navigator.pop(ctx);
                    },
                    child: const Text('Apply Filters'),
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
    final query = _queryController.text.trim().toLowerCase();

    final results = state.items.where((item) {
      if (item.status == ItemStatus.archived) return false;
      if (!_includeReturned && item.status == ItemStatus.returned) return false;
      if (_type == 'lost' && item.type != PostType.lost) return false;
      if (_type == 'found' && item.type != PostType.found) return false;
      if (_category != 'All' && item.category != _category) return false;
      if (_building != 'All' && item.building != _building) return false;
      if (_securityOnly && !item.heldBySecurity) return false;
      if (query.isNotEmpty) {
        final hay =
            '${item.title} ${item.description} ${item.building} ${item.spot} ${item.category}'
                .toLowerCase();
        if (!hay.contains(query)) return false;
      }
      return true;
    }).toList();

    return Scaffold(
      appBar: AppBar(
        title: const Text('Search & Filter'),
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: 12),
            child: TextButton(
              style: TextButton.styleFrom(
                backgroundColor: AppColors.amber,
                foregroundColor: AppColors.navyDark,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(10),
                ),
              ),
              onPressed: _openFilterSheet,
              child: Text(
                _activeFilterCount > 0
                    ? 'Filters ($_activeFilterCount)'
                    : 'Filters',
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
            padding: const EdgeInsets.all(14),
            child: TextField(
              controller: _queryController,
              onChanged: (_) => setState(() {}),
              decoration: const InputDecoration(
                prefixIcon: Icon(Icons.search),
                hintText: 'Search headphones, keys, CSIT Department...',
              ),
            ),
          ),
          const Divider(height: 1, color: AppColors.border),
          Expanded(
            child: results.isEmpty
                ? const Center(
                    child: Text(
                      'No items found matching your search.',
                      style: TextStyle(color: AppColors.textSecondary),
                    ),
                  )
                : ListView.separated(
                    padding: const EdgeInsets.all(16),
                    itemCount: results.length,
                    separatorBuilder: (_, __) => const SizedBox(height: 10),
                    itemBuilder: (_, idx) {
                      final item = results[idx];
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
}
