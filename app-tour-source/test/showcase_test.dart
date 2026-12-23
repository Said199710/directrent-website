import 'package:directrent_website_preview/main.dart';
import 'package:flutter/material.dart';
import 'package:directrent_website_preview/features/landlord/screens/landlord_overview.dart';
import 'package:directrent_website_preview/features/home/screens/tenant_overview.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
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
    await tester.pump(const Duration(seconds: 4));
    await tester.pump(const Duration(milliseconds: 400));
    expect(find.text('tenant@example.invalid'), findsOneWidget);
    await tester.pump(const Duration(seconds: 4));
    await tester.pump(const Duration(milliseconds: 400));
    expect(find.text('Unaingizwa…'), findsNWidgets(2));
    await tester.pump(const Duration(seconds: 4));
    await tester.pump(const Duration(milliseconds: 400));
    expect(find.byType(DemoDashboard), findsNWidgets(2));
    expect(find.text('Rudia maelekezo'), findsOneWidget);
    expect(tester.takeException(), isNull);
  });
}
