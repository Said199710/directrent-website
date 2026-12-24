import 'package:directrent_website_preview/main.dart';
import 'package:directrent_website_preview/search_journey.dart';
import 'package:flutter/material.dart';
import 'package:directrent_website_preview/features/landlord/screens/landlord_overview.dart';
import 'package:directrent_website_preview/features/home/screens/tenant_overview.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets(
    'compact desktop keeps readable copy left and both phones right',
    (tester) async {
      tester.view.physicalSize = const Size(1120, 534);
      tester.view.devicePixelRatio = 1;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);
      await tester.pumpWidget(const PreviewApp());
      await tester.pumpAndSettle();
      final copy = tester.getRect(
        find.byKey(const ValueKey('desktop-tour-copy')),
      );
      final phones = tester.getRect(
        find.byKey(const ValueKey('desktop-tour-phones')),
      );
      final tenant = tester.getRect(find.byType(PhonePreview).at(0));
      final landlord = tester.getRect(find.byType(PhonePreview).at(1));
      expect(copy.right, lessThan(phones.left));
      expect(tenant.right, lessThan(landlord.left));
      expect(tenant.width, greaterThan(200));
      expect(tenant.bottom, lessThanOrEqualTo(534));
      expect(landlord.bottom, lessThanOrEqualTo(534));
      expect(copy.bottom, lessThanOrEqualTo(534));
      expect(tester.takeException(), isNull);
      for (int i = 1; i <= 11; i++) {
        await tester.pump(Duration(milliseconds: i == 1 ? 4000 : 3200));
        await tester.pump(const Duration(milliseconds: 800));
        expect(find.text('${i + 1}/12'), findsOneWidget);
        expect(
          tester.getRect(find.byType(PhonePreview).at(0)).bottom,
          lessThanOrEqualTo(534),
          reason: 'Tenant scene $i',
        );
        expect(
          tester.getRect(find.byType(PhonePreview).at(1)).bottom,
          lessThanOrEqualTo(534),
          reason: 'Landlord scene $i',
        );
        expect(
          tester
              .getRect(find.byKey(const ValueKey('desktop-tour-copy')))
              .bottom,
          lessThanOrEqualTo(534),
          reason: 'Copy scene $i',
        );
        expect(
          tester.takeException(),
          isNull,
          reason: 'Desktop compact scene $i',
        );
      }
      await tester.tap(find.byKey(const ValueKey('tour-play')));
      await tester.pumpAndSettle();
      expect(find.text('1/12'), findsOneWidget);
      expect(tester.takeException(), isNull);
      await tester.pumpWidget(const SizedBox.shrink());
    },
  );

  testWidgets('both demo roles render with original shared components', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(1200, 1000);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    await tester.pumpWidget(const PreviewApp(autoplay: false));
    await tester.pumpAndSettle();
    expect(find.text('For tenants'), findsOneWidget);
    expect(find.text('For landlords'), findsOneWidget);
    expect(find.byType(LandlordOverview), findsOneWidget);
    expect(find.byType(TenantSearchBanner), findsOneWidget);
    expect(find.byType(TenantHomes), findsOneWidget);
    expect(find.text('Karibu DirectRent'), findsOneWidget);
    expect(find.text('DirectRent Mwenye Nyumba'), findsOneWidget);
    expect(tester.takeException(), isNull);
    await tester.tap(find.text('Tafuta nyumba'));
    await tester.pumpAndSettle();
    expect(find.text('Rudi kwenye muhtasari'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
  testWidgets('phone width stacks tenant and landlord safely', (tester) async {
    tester.view.physicalSize = const Size(360, 800);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    await tester.pumpWidget(const PreviewApp(autoplay: false));
    await tester.pumpAndSettle();
    expect(find.text('For tenants'), findsOneWidget);
    expect(find.text('For landlords'), findsOneWidget);
    expect(find.byType(LandlordOverview), findsOneWidget);
    expect(find.byType(TenantSearchBanner), findsOneWidget);
    expect(find.byType(TenantHomes), findsOneWidget);

    // On a narrow physical viewport, both action grids still have two columns.
    final tenant0 = tester.getCenter(
      find.byKey(const ValueKey('tenant-action-0')),
    );
    final tenant1 = tester.getCenter(
      find.byKey(const ValueKey('tenant-action-1')),
    );
    final tenant2 = tester.getCenter(
      find.byKey(const ValueKey('tenant-action-2')),
    );
    final tenant4 = tester.getCenter(
      find.byKey(const ValueKey('tenant-action-4')),
    );
    expect(tenant0.dy, closeTo(tenant1.dy, 2));
    expect(tenant0.dx, lessThan(tenant1.dx));
    expect(tenant2.dy, greaterThan(tenant0.dy));
    expect(tenant4.dy, greaterThan(tenant2.dy));
    final landlord0 = tester.getCenter(
      find.byKey(const ValueKey('landlord-add')),
    );
    final landlord1 = tester.getCenter(
      find.byKey(const ValueKey('landlord-tenants')),
    );
    final landlord2 = tester.getCenter(
      find.byKey(const ValueKey('landlord-listings')),
    );
    expect(landlord0.dy, closeTo(landlord1.dy, 2));
    expect(landlord0.dx, lessThan(landlord1.dx));
    expect(landlord2.dy, greaterThan(landlord0.dy));
    final metricsA = tester.getCenter(find.text('Matangazo'));
    final metricsB = tester.getCenter(find.text('Zilizo wazi'));
    final metricsC = tester.getCenter(find.text('Zilizopangwa'));
    expect(metricsA.dy, closeTo(metricsB.dy, 2));
    expect(metricsA.dx, lessThan(metricsB.dx));
    expect(metricsC.dy, greaterThan(metricsA.dy));
    expect(tester.takeException(), isNull);
  });
  testWidgets('autoplay presents simulated login, then actual demo dashboard', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(1200, 1000);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    await tester.pumpWidget(const PreviewApp());
    await tester.pumpAndSettle();
    expect(find.byType(TourLogin), findsNWidgets(2));
    expect(find.byType(TextField), findsNothing);
    for (int i = 1; i <= 11; i++) {
      await tester.pump(Duration(milliseconds: i == 1 ? 4000 : 3200));
      await tester.pump(const Duration(milliseconds: 800));
      expect(find.text('${i + 1}/12'), findsOneWidget);
      expect(tester.takeException(), isNull, reason: 'desktop stage $i');
      if (i == 1) expect(find.text('tenant@example.invalid'), findsOneWidget);
      if (i == 2) expect(find.text('Unaingizwa…'), findsNWidgets(2));
      if (i == 3) expect(find.byType(DemoDashboard), findsNWidgets(2));
      if (i == 4) expect(find.text('Onyesha nyumba'), findsOneWidget);
      if (i == 5) expect(find.text('Matokeo 1'), findsOneWidget);
      if (i == 6) {
        expect(find.text('Video ya nyumba'), findsOneWidget);
        expect(find.text('Omba kutazama nyumba'), findsOneWidget);
      }
      if (i == 7) {
        expect(find.text('Vipengele vya nyumba'), findsOneWidget);
        expect(find.text('Uaminifu na ukadiriaji'), findsOneWidget);
      }
      if (i == 8) expect(find.text('Mahali ilipo'), findsOneWidget);
      if (i == 9)
        expect(find.byKey(const ValueKey('request-dialog')), findsOneWidget);
      if (i == 10) {
        expect(
          find.byKey(const ValueKey('submitted-still-details')),
          findsOneWidget,
        );
        expect(find.text('Maelezo ya nyumba'), findsOneWidget);
        expect(find.byKey(const ValueKey('request-dialog')), findsNothing);
      }
      expect(find.byType(TextField), findsNothing);
    }
    expect(find.text('Inasubiri idhini ya mwenye nyumba'), findsOneWidget);
    expect(find.text('LIMEKUBALIWA'), findsOneWidget);
    expect(find.text('Rudia maelekezo'), findsOneWidget);
    expect(find.byType(DemoDashboard), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
  testWidgets('mobile search scenes render without overflow and pause/replay', (
    tester,
  ) async {
    tester.view.physicalSize = const Size(360, 800);
    tester.view.devicePixelRatio = 1;
    addTearDown(tester.view.resetPhysicalSize);
    addTearDown(tester.view.resetDevicePixelRatio);
    await tester.pumpWidget(const PreviewApp());
    await tester.pumpAndSettle();
    await tester.tap(find.byKey(const ValueKey('tour-play')));
    await tester.pumpAndSettle();
    await tester.pump(const Duration(seconds: 8));
    expect(find.text('1/12'), findsOneWidget);
    await tester.tap(find.byKey(const ValueKey('tour-play')));
    await tester.pumpAndSettle();
    for (int i = 1; i <= 11; i++) {
      await tester.pump(Duration(milliseconds: i == 1 ? 4000 : 3200));
      await tester.pump(const Duration(milliseconds: 800));
      expect(find.text('${i + 1}/12'), findsOneWidget);
      expect(tester.takeException(), isNull, reason: 'scene $i');
    }
    expect(find.text('Inasubiri idhini ya mwenye nyumba'), findsOneWidget);
    await tester.tap(find.byKey(const ValueKey('tour-play')));
    await tester.pumpAndSettle();
    expect(find.text('1/12'), findsOneWidget);
    await tester.pumpWidget(const SizedBox.shrink());
  });
}
