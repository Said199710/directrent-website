import 'package:flutter/material.dart';

/// Shared home layout: natural-height cards and a bounded reading width.
class HomeDashboardBody extends StatelessWidget {
  const HomeDashboardBody({super.key, required this.children, required this.onRefresh});
  final List<Widget> children;
  final Future<void> Function() onRefresh;

  @override
  Widget build(BuildContext context) => RefreshIndicator(
    onRefresh: onRefresh,
    child: SingleChildScrollView(
      physics: const AlwaysScrollableScrollPhysics(),
      child: SafeArea(
        top: false,
        child: Center(
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 1120),
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 16, 16, 32),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: children,
              ),
            ),
          ),
        ),
      ),
    ),
  );
}

class HomeDashboardGrid extends StatelessWidget {
  const HomeDashboardGrid({super.key, required this.children, this.minCardWidth = 240});
  final List<Widget> children;
  final double minCardWidth;

  @override
  Widget build(BuildContext context) => LayoutBuilder(builder: (context, constraints) {
    final scale = MediaQuery.textScalerOf(context).scale(14) / 14;
    final minimum = minCardWidth * scale.clamp(1.0, 2.0);
    final columns = ((constraints.maxWidth + 12) / (minimum + 12)).floor().clamp(1, 4);
    final width = (constraints.maxWidth - (columns - 1) * 12) / columns;
    return Wrap(
      spacing: 12,
      runSpacing: 12,
      children: [for (final child in children) SizedBox(width: width, child: child)],
    );
  });
}

class HomeDashboardCard extends StatelessWidget {
  const HomeDashboardCard({
    super.key, required this.title, required this.icon, this.subtitle,
    this.value, this.onTap, this.color,
  });
  final String title;
  final String? subtitle;
  final String? value;
  final IconData icon;
  final Color? color;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    final accent = color ?? scheme.primary;
    return Material(
      color: scheme.surface,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(20),
        side: BorderSide(color: scheme.outlineVariant),
      ),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(18),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(children: [
                Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(color: accent.withValues(alpha: 0.12), borderRadius: BorderRadius.circular(12)),
                  child: Icon(icon, color: accent, size: 24),
                ),
                const Spacer(),
                if (onTap != null) Icon(Icons.arrow_forward_rounded, size: 20, color: scheme.onSurfaceVariant),
              ]),
              const SizedBox(height: 14),
              if (value != null) ...[
                Text(value!, style: Theme.of(context).textTheme.headlineSmall?.copyWith(fontWeight: FontWeight.w800)),
                const SizedBox(height: 4),
              ],
              Text(title, style: Theme.of(context).textTheme.titleSmall?.copyWith(fontWeight: FontWeight.w700)),
              if (subtitle != null) ...[
                const SizedBox(height: 6),
                Text(subtitle!, style: TextStyle(color: scheme.onSurfaceVariant, height: 1.45)),
              ],
            ],
          ),
        ),
      ),
    );
  }
}
