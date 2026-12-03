import 'package:flutter/material.dart';
import 'data/campus_state.dart';
import 'screens/auth_screens.dart';
import 'services/supabase_service.dart';
import 'theme/app_theme.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await SupabaseService.initializeIfConfigured();
  runApp(const CampusFindApp());
}

class CampusFindApp extends StatefulWidget {
  const CampusFindApp({super.key});

  @override
  State<CampusFindApp> createState() => _CampusFindAppState();
}

class _CampusFindAppState extends State<CampusFindApp> {
  final CampusState _campusState = CampusState();

  @override
  void initState() {
    super.initState();
    _campusState.bootstrapFromSupabase();
  }

  @override
  void dispose() {
    _campusState.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return CampusStateScope(
      state: _campusState,
      child: MaterialApp(
        title: 'CampusFind',
        debugShowCheckedModeBanner: false,
        theme: AppTheme.lightTheme,
        home: const SplashScreen(),
      ),
    );
  }
}
