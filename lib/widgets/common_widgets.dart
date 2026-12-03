import 'package:flutter/material.dart';
import '../models/models.dart';
import '../theme/app_theme.dart';

class StatusBadge extends StatelessWidget {
  final String label;
  final Color fg;
  final Color bg;

  const StatusBadge({
    super.key,
    required this.label,
    required this.fg,
    required this.bg,
  });

  factory StatusBadge.forItem(CampusItem item) {
    if (item.status == ItemStatus.returned) {
      return const StatusBadge(
        label: 'RETURNED',
        fg: AppColors.returnedFg,
        bg: AppColors.returnedBg,
      );
    }
    if (item.type == PostType.lost) {
      return const StatusBadge(
        label: 'LOST',
        fg: AppColors.lostFg,
        bg: AppColors.lostBg,
      );
    }
    return const StatusBadge(
      label: 'FOUND',
      fg: AppColors.foundFg,
      bg: AppColors.foundBg,
    );
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(6),
      ),
      child: Text(
        label,
        style: TextStyle(
          fontSize: 11,
          fontWeight: FontWeight.w600,
          color: fg,
          letterSpacing: 0.2,
        ),
      ),
    );
  }
}

class CampusItemCard extends StatelessWidget {
  final CampusItem item;
  final VoidCallback onTap;

  const CampusItemCard({
    super.key,
    required this.item,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppColors.surface,
      borderRadius: BorderRadius.circular(16),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(16),
        child: Container(
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: AppColors.border),
          ),
          child: Row(
            children: [
              Container(
                width: 84,
                height: 84,
                decoration: BoxDecoration(
                  color: AppColors.navyTint,
                  borderRadius: BorderRadius.circular(12),
                ),
                child: Icon(
                  _categoryIcon(item.category),
                  color: AppColors.navy,
                  size: 30,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Wrap(
                      spacing: 6,
                      runSpacing: 4,
                      children: [
                        StatusBadge.forItem(item),
                        if (item.heldBySecurity)
                          const StatusBadge(
                            label: 'Security Desk',
                            fg: AppColors.securityFg,
                            bg: AppColors.securityBg,
                          ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Text(
                      item.title,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w600,
                        color: AppColors.textPrimary,
                        height: 1.3,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      '${item.building} · ${item.timeAgo} · ${item.posterRole.label}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w500,
                        color: AppColors.textSecondary,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  static IconData _categoryIcon(String category) {
    switch (category) {
      case 'Electronics':
        return Icons.headphones_outlined;
      case 'Keys & IDs':
        return Icons.vpn_key_outlined;
      case 'Bags & Clothing':
        return Icons.backpack_outlined;
      case 'Books & Notes':
        return Icons.menu_book_outlined;
      default:
        return Icons.inventory_2_outlined;
    }
  }
}
