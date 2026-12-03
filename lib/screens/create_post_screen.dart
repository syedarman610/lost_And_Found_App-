import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import '../data/campus_state.dart';
import '../models/models.dart';
import '../theme/app_theme.dart';
import 'item_detail_screen.dart';

class CreatePostScreen extends StatefulWidget {
  const CreatePostScreen({super.key});

  @override
  State<CreatePostScreen> createState() => _CreatePostScreenState();
}

class _CreatePostScreenState extends State<CreatePostScreen> {
  PostType _postType = PostType.found;
  String _category = CampusState.categories.first;
  String _building = CampusState.buildings.first;
  String? _photoPath;
  bool _heldBySecurity = false;

  final _titleController = TextEditingController();
  final _spotController = TextEditingController();
  final _descController = TextEditingController();
  final _verifyController = TextEditingController();

  @override
  void dispose() {
    _titleController.dispose();
    _spotController.dispose();
    _descController.dispose();
    _verifyController.dispose();
    super.dispose();
  }

  Future<void> _pickPhoto(ImageSource source) async {
    final picker = ImagePicker();
    final file = await picker.pickImage(source: source, maxWidth: 1200);
    if (file != null) {
      setState(() => _photoPath = file.path);
    }
  }

  @override
  Widget build(BuildContext context) {
    final state = CampusStateScope.of(context);
    final isSecurity = state.currentUser.role == UserRole.security;

    return Scaffold(
      appBar: AppBar(
        backgroundColor: AppColors.surface,
        foregroundColor: AppColors.textPrimary,
        title: const Text(
          'Post Lost or Found Item',
          style: TextStyle(color: AppColors.textPrimary),
        ),
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          const Text(
            'Report Type',
            style: TextStyle(fontSize: 13, fontWeight: FontWeight.w600),
          ),
          const SizedBox(height: 6),
          SegmentedButton<PostType>(
            segments: const [
              ButtonSegment(
                value: PostType.found,
                label: Text('I Found Something'),
              ),
              ButtonSegment(
                value: PostType.lost,
                label: Text('I Lost Something'),
              ),
            ],
            selected: {_postType},
            onSelectionChanged: (s) => setState(() => _postType = s.first),
          ),
          const SizedBox(height: 16),
          Row(
            children: [
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: () => _pickPhoto(ImageSource.camera),
                  icon: const Icon(Icons.photo_camera_outlined),
                  label: const Text('Camera'),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: () => _pickPhoto(ImageSource.gallery),
                  icon: const Icon(Icons.photo_library_outlined),
                  label: Text(_photoPath == null ? 'Gallery' : 'Photo Added ✓'),
                ),
              ),
            ],
          ),
          const SizedBox(height: 14),
          TextField(
            controller: _titleController,
            decoration: const InputDecoration(
              labelText: 'Item Title',
              hintText: 'e.g., Black Sony Wireless Headphones',
            ),
          ),
          const SizedBox(height: 14),
          DropdownButtonFormField<String>(
            initialValue: _category,
            decoration: const InputDecoration(labelText: 'Category'),
            items: CampusState.categories
                .map((c) => DropdownMenuItem(value: c, child: Text(c)))
                .toList(),
            onChanged: (v) {
              if (v != null) setState(() => _category = v);
            },
          ),
          if (_category == 'Keys & IDs') ...[
            const SizedBox(height: 10),
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: AppColors.amberTint,
                borderRadius: BorderRadius.circular(12),
              ),
              child: const Text(
                'Privacy reminder: Cover student ID numbers, license digits, or credit card numbers before posting.',
                style: TextStyle(fontSize: 12.5, color: AppColors.navyDark),
              ),
            ),
          ],
          const SizedBox(height: 14),
          DropdownButtonFormField<String>(
            initialValue: _building,
            decoration:
                const InputDecoration(labelText: 'Campus Building / Zone'),
            items: CampusState.buildings
                .map((b) => DropdownMenuItem(value: b, child: Text(b)))
                .toList(),
            onChanged: (v) {
              if (v != null) setState(() => _building = v);
            },
          ),
          const SizedBox(height: 14),
          TextField(
            controller: _spotController,
            decoration: const InputDecoration(
              labelText: 'Specific Spot (Optional)',
              hintText: 'e.g., 2nd floor quiet study table',
            ),
          ),
          const SizedBox(height: 14),
          TextField(
            controller: _descController,
            maxLines: 3,
            decoration: const InputDecoration(
              labelText: 'Description',
              hintText: 'Color, brand, or context details...',
            ),
          ),
          if (_postType == PostType.found) ...[
            const SizedBox(height: 14),
            TextField(
              controller: _verifyController,
              decoration: const InputDecoration(
                labelText: 'Ownership Verification Question',
                hintText: 'e.g., What sticker or mark is inside?',
              ),
            ),
            const SizedBox(height: 8),
            Wrap(
              spacing: 8,
              children: [
                'What sticker or case design is on it?',
                'What item is inside the front pocket?',
              ].map((preset) {
                return ActionChip(
                  label: Text(preset, style: const TextStyle(fontSize: 12)),
                  onPressed: () =>
                      setState(() => _verifyController.text = preset),
                );
              }).toList(),
            ),
          ],
          if (isSecurity) ...[
            const SizedBox(height: 8),
            CheckboxListTile(
              contentPadding: EdgeInsets.zero,
              title: const Text('Log as Held at Campus Security Desk'),
              value: _heldBySecurity,
              onChanged: (v) => setState(() => _heldBySecurity = v ?? false),
            ),
          ],
          const SizedBox(height: 20),
          ElevatedButton(
            onPressed: () {
              if (_titleController.text.trim().isEmpty) {
                ScaffoldMessenger.of(context).showSnackBar(
                  const SnackBar(content: Text('Please enter an item title')),
                );
                return;
              }
              final created = state.publishItem(
                type: _postType,
                title: _titleController.text,
                category: _category,
                building: _building,
                spot: _spotController.text,
                description: _descController.text,
                photoPath: _photoPath,
                verificationQuestion: _verifyController.text,
                heldBySecurity: _heldBySecurity,
              );
              Navigator.pushReplacement(
                context,
                MaterialPageRoute(
                  builder: (_) => ItemDetailScreen(itemId: created.id),
                ),
              );
            },
            child: const Text('Publish Post'),
          ),
        ],
      ),
    );
  }
}
