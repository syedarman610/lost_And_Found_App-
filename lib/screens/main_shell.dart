import 'package:flutter/material.dart';
import '../data/campus_state.dart';
import '../theme/app_theme.dart';
import 'create_post_screen.dart';
import 'feed_screen.dart';
import 'messaging_screens.dart';
import 'profile_and_security_screens.dart';
import 'search_screen.dart';

class MainShell extends StatefulWidget {
  const MainShell({super.key});

  @override
  State<MainShell> createState() => _MainShellState();
}

class _MainShellState extends State<MainShell> {
  int _tabIndex = 0;

  @override
  Widget build(BuildContext context) {
    final unread = CampusStateScope.of(context).totalUnreadMessages;
    final pages = const [
      FeedScreen(),
      SearchScreen(),
      SizedBox.shrink(),
      InboxScreen(),
      ProfileScreen(),
    ];

    return Scaffold(
      body: IndexedStack(
        index: _tabIndex,
        children: pages,
      ),
      bottomNavigationBar: NavigationBar(
        backgroundColor: AppColors.surface,
        indicatorColor: AppColors.navyTint,
        selectedIndex: _tabIndex,
        onDestinationSelected: (idx) {
          if (idx == 2) {
            Navigator.push(
              context,
              MaterialPageRoute(builder: (_) => const CreatePostScreen()),
            );
            return;
          }
          setState(() => _tabIndex = idx);
        },
        destinations: [
          const NavigationDestination(
            icon: Icon(Icons.home_outlined),
            selectedIcon: Icon(Icons.home, color: AppColors.navy),
            label: 'Feed',
          ),
          const NavigationDestination(
            icon: Icon(Icons.search_outlined),
            selectedIcon: Icon(Icons.search, color: AppColors.navy),
            label: 'Search',
          ),
          NavigationDestination(
            icon: Container(
              width: 44,
              height: 32,
              decoration: BoxDecoration(
                color: AppColors.amber,
                borderRadius: BorderRadius.circular(10),
              ),
              child: const Icon(Icons.add, color: AppColors.navyDark),
            ),
            label: 'Post',
          ),
          NavigationDestination(
            icon: Badge(
              isLabelVisible: unread > 0,
              label: Text('$unread'),
              backgroundColor: AppColors.amber,
              textColor: AppColors.navyDark,
              child: const Icon(Icons.chat_bubble_outline),
            ),
            selectedIcon: const Icon(Icons.chat_bubble, color: AppColors.navy),
            label: 'Messages',
          ),
          const NavigationDestination(
            icon: Icon(Icons.person_outline),
            selectedIcon: Icon(Icons.person, color: AppColors.navy),
            label: 'Profile',
          ),
        ],
      ),
    );
  }
}
