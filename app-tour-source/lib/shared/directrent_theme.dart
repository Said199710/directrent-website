import 'package:flutter/material.dart';

class DirectRentTheme {
  static const Color darkBackground = Color(0xFF0B1120);
  static const Color darkSurface = Color(0xFF111827);
  static const Color darkElevated = Color(0xFF1F2937);
  static const Color primary = Color(0xFF1559B7);
  static const Color success = Color(0xFF22C55E);
  static const Color warning = Color(0xFFF59E0B);
  static const Color danger = Color(0xFFEF4444);
  static const Color darkText = Color(0xFFF9FAFB);
  static const Color darkTextSecondary = Color(0xFF9CA3AF);

  static const Color lightBackground = Color(0xFFF8FAFC);
  static const Color brandGreen = Color(0xFF15803D);

  static ThemeData get light => _build(Brightness.light);
  static ThemeData get dark => _build(Brightness.dark);

  static ThemeData _build(Brightness brightness) {
    final darkMode = brightness == Brightness.dark;
    final scheme = ColorScheme.fromSeed(seedColor: primary, brightness: brightness).copyWith(
      primary: darkMode ? const Color(0xFF93C5FD) : primary,
      onPrimary: darkMode ? const Color(0xFF102A4C) : Colors.white,
      primaryContainer: darkMode ? const Color(0xFF173B67) : const Color(0xFFE8F0FC),
      onPrimaryContainer: darkMode ? const Color(0xFFDBEAFE) : const Color(0xFF123D79),
      secondary: darkMode ? const Color(0xFF86EFAC) : brandGreen,
      onSecondary: darkMode ? const Color(0xFF12351E) : Colors.white,
      surface: darkMode ? darkSurface : Colors.white,
      surfaceContainerHighest: darkMode ? darkElevated : const Color(0xFFF1F5F9),
      onSurface: darkMode ? darkText : const Color(0xFF172033),
      onSurfaceVariant: darkMode ? const Color(0xFFCBD5E1) : const Color(0xFF475569),
      outline: darkMode ? const Color(0xFF94A3B8) : const Color(0xFF64748B),
      outlineVariant: darkMode ? const Color(0xFF334155) : const Color(0xFFCBD5E1),
      error: darkMode ? const Color(0xFFFCA5A5) : const Color(0xFFB91C1C),
      onError: darkMode ? const Color(0xFF450A0A) : Colors.white,
    );
    final shape = RoundedRectangleBorder(borderRadius: BorderRadius.circular(14));
    final border = OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: BorderSide(color: scheme.outline));
    return ThemeData(
      useMaterial3: true, brightness: brightness, colorScheme: scheme,
      scaffoldBackgroundColor: darkMode ? darkBackground : lightBackground,
      appBarTheme: AppBarTheme(
        backgroundColor: darkMode ? darkBackground : lightBackground,
        foregroundColor: scheme.onSurface, surfaceTintColor: Colors.transparent,
        elevation: 0, scrolledUnderElevation: 0,
        titleTextStyle: TextStyle(color: scheme.onSurface, fontSize: 20, fontWeight: FontWeight.w700),
      ),
      cardTheme: CardThemeData(color: scheme.surface, surfaceTintColor: Colors.transparent, elevation: 0,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20), side: BorderSide(color: scheme.outlineVariant))),
      filledButtonTheme: FilledButtonThemeData(style: FilledButton.styleFrom(
        backgroundColor: scheme.primary, foregroundColor: scheme.onPrimary,
        minimumSize: const Size(48, 48), padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
        shape: shape, textStyle: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15))),
      elevatedButtonTheme: ElevatedButtonThemeData(style: ElevatedButton.styleFrom(
        backgroundColor: scheme.primary, foregroundColor: scheme.onPrimary, elevation: 0,
        minimumSize: const Size(48, 48), padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
        shape: shape, textStyle: const TextStyle(fontWeight: FontWeight.w700, fontSize: 15))),
      outlinedButtonTheme: OutlinedButtonThemeData(style: OutlinedButton.styleFrom(
        foregroundColor: scheme.primary, minimumSize: const Size(48, 48),
        side: BorderSide(color: scheme.outline), shape: shape,
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12))),
      textButtonTheme: TextButtonThemeData(style: TextButton.styleFrom(
        foregroundColor: scheme.primary, minimumSize: const Size(48, 48))),
      inputDecorationTheme: InputDecorationTheme(
        filled: true, fillColor: scheme.surface, border: border, enabledBorder: border,
        focusedBorder: border.copyWith(borderSide: BorderSide(color: scheme.primary, width: 2)),
        errorBorder: border.copyWith(borderSide: BorderSide(color: scheme.error)),
        focusedErrorBorder: border.copyWith(borderSide: BorderSide(color: scheme.error, width: 2)),
        labelStyle: TextStyle(color: scheme.onSurfaceVariant), hintStyle: TextStyle(color: scheme.onSurfaceVariant),
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16)),
      navigationBarTheme: NavigationBarThemeData(
        backgroundColor: scheme.surface, surfaceTintColor: Colors.transparent,
        indicatorColor: scheme.primaryContainer,
        labelTextStyle: WidgetStateProperty.resolveWith((states) => TextStyle(
          fontSize: 11, fontWeight: states.contains(WidgetState.selected) ? FontWeight.w700 : FontWeight.w500,
          color: states.contains(WidgetState.selected) ? scheme.primary : scheme.onSurfaceVariant))),
      bottomSheetTheme: BottomSheetThemeData(backgroundColor: scheme.surface, surfaceTintColor: Colors.transparent,
        shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(24)))),
      dialogTheme: DialogThemeData(backgroundColor: scheme.surface, surfaceTintColor: Colors.transparent,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(24))),
      dividerTheme: DividerThemeData(color: scheme.outlineVariant, thickness: 1),
      progressIndicatorTheme: ProgressIndicatorThemeData(color: scheme.primary),
      floatingActionButtonTheme: FloatingActionButtonThemeData(backgroundColor: scheme.primary, foregroundColor: scheme.onPrimary),
      chipTheme: ChipThemeData(backgroundColor: scheme.surfaceContainerHighest, selectedColor: scheme.primaryContainer,
        side: BorderSide(color: scheme.outlineVariant), labelStyle: TextStyle(color: scheme.onSurface)),
      snackBarTheme: SnackBarThemeData(backgroundColor: darkMode ? const Color(0xFFE2E8F0) : const Color(0xFF172033),
        contentTextStyle: TextStyle(color: darkMode ? const Color(0xFF172033) : Colors.white)),
    );
  }

  static bool isDark(BuildContext context) =>
      Theme.of(context).brightness == Brightness.dark;

  static Color cardColor(BuildContext context) =>
      isDark(context) ? darkSurface : Theme.of(context).colorScheme.surface;

  static Color elevatedCardColor(BuildContext context) => isDark(context)
      ? darkElevated
      : Theme.of(context).colorScheme.surfaceContainerHighest;

  static Color textColor(BuildContext context) =>
      isDark(context) ? darkText : Theme.of(context).colorScheme.onSurface;

  static Color secondaryTextColor(BuildContext context) => isDark(context)
      ? darkTextSecondary
      : Theme.of(context).colorScheme.onSurfaceVariant;

  static Color softBorder(BuildContext context) => isDark(context)
      ? Colors.white.withValues(alpha: 0.08)
      : Colors.black.withValues(alpha: 0.06);
}
