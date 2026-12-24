import 'dart:async';

import 'search_journey.dart';

import 'package:flutter/material.dart';

import 'shared/directrent_theme.dart';
import 'shared/home_dashboard_layout.dart';
import 'shared/directrent_branding.dart';
import 'features/landlord/screens/landlord_overview.dart';
import 'features/home/screens/tenant_overview.dart';
import 'features/listings/models/listing_model.dart';

void main() => runApp(const PreviewApp());

class PreviewApp extends StatelessWidget {
  const PreviewApp({super.key, this.autoplay = true});
  final bool autoplay;
  @override
  Widget build(BuildContext context) => MaterialApp(
    debugShowCheckedModeBanner: false,
    title: 'DirectRent | Interactive app preview',
    theme: DirectRentTheme.light,
    home: Showcase(autoplay: autoplay),
  );
}

class Showcase extends StatefulWidget {
  const Showcase({super.key, required this.autoplay});
  final bool autoplay;
  @override
  State<Showcase> createState() => _ShowcaseState();
}

class _ShowcaseState extends State<Showcase> {
  Timer? _tourTimer;
  late int step;
  late bool playing;
  static const captions = [
    'Hatua 1 — Fungua DirectRent. Ukiwa mpya, fungua akaunti na uchague aina ya akaunti.',
    'Hatua 2 — Chagua barua pepe au simu, kisha weka taarifa zako kwenye app halisi.',
    'Hatua 3 — Bonyeza Ingia. Akaunti yako ndiyo inayotambua upande wako.',
    'Hatua 4 — Umefika kwenye dashboard ya mpangaji au mwenye nyumba.',
    'Hatua 5 — Mpangaji anafungua Tafuta nyumba na kuchagua eneo analotaka.',
    'Hatua 6 — Anaona nyumba zinazolingana na eneo lake, bei na taarifa za uhakiki.',
    'Hatua 7 — Anafungua nyumba: anaona bei, uhakiki, video na picha.',
    'Hatua 8 — Anascroll kuona vipengele, ukadiriaji na maelezo ya nyumba.',
    'Hatua 9 — Anaona masharti ya eneo kamili na malipo, kisha anachagua kuomba kutazama.',
    'Hatua 10 — Anachagua tarehe na muda wa kutazama na kutuma ombi la mfano.',
    'Hatua 11 — Baada ya kutuma, anabaki hapa. Anaamua mwenyewe kugusa alama ya jicho (Maombi).',
    'Hatua 12 — Anaangalia status ya maombi yake: inasubiri au limekubaliwa. Hakuna ombi halisi.',
  ];

  @override
  void initState() {
    super.initState();
    step = widget.autoplay ? 0 : 3;
    playing = widget.autoplay;
    if (playing) _schedule();
  }

  void _schedule() {
    _tourTimer?.cancel();
    _tourTimer = Timer.periodic(const Duration(seconds: 4), (_) {
      if (!mounted) return;
      setState(() {
        step += 1;
        if (step == captions.length - 1) {
          playing = false;
          _tourTimer?.cancel();
        }
      });
    });
  }

  void _toggleTour() {
    setState(() {
      if (playing) {
        playing = false;
        _tourTimer?.cancel();
      } else {
        if (step == captions.length - 1) step = 0;
        playing = true;
        _schedule();
      }
    });
  }

  void _skip() {
    _tourTimer?.cancel();
    setState(() {
      step = captions.length - 1;
      playing = false;
    });
  }

  @override
  void dispose() {
    _tourTimer?.cancel();
    super.dispose();
  }

  // Desktop uses available horizontal space instead of scaling the entire
  // original vertical presentation. The same phone widgets and timer remain.
  Widget _desktopShowcase(BoxConstraints box) {
    const horizontal = 24.0;
    const vertical = 12.0;
    const separation = 24.0;
    const phoneGap = 18.0;
    final contentWidth = box.maxWidth.clamp(900.0, 1200.0).toDouble();
    final compact = box.maxHeight < 650;
    final copyWidth = compact
        ? (contentWidth * .39).clamp(320.0, 440.0).toDouble()
        : (contentWidth * .34).clamp(290.0, 390.0).toDouble();
    final widthLimit =
        (contentWidth - 2 * horizontal - copyWidth - separation - phoneGap) / 2;
    // The phone's aspect ratio is unchanged, with room for labels and padding.
    final heightLimit = 14 + (box.maxHeight - 116) * 360 / 740;
    final phoneWidth = (widthLimit < heightLimit ? widthLimit : heightLimit)
        .clamp(160.0, 390.0)
        .toDouble();
    return SingleChildScrollView(
      child: Center(
        child: ConstrainedBox(
          constraints: BoxConstraints(maxWidth: 1200, minHeight: box.maxHeight),
          child: Padding(
            padding: const EdgeInsets.symmetric(
              horizontal: horizontal,
              vertical: vertical,
            ),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.center,
              children: [
                SizedBox(
                  key: const ValueKey('desktop-tour-copy'),
                  width: copyWidth,
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Row(
                        children: [
                          Image.asset(
                            DirectRentBranding.logoAsset,
                            width: 42,
                            height: 42,
                          ),
                          const SizedBox(width: 8),
                          const Text(
                            'DirectRent',
                            style: TextStyle(
                              fontSize: 24,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                        ],
                      ),
                      SizedBox(height: compact ? 10 : 20),
                      Text(
                        'Rental technology that works for both sides.',
                        style: TextStyle(
                          fontSize: compact ? 28 : 38,
                          fontWeight: FontWeight.w800,
                          color: const Color(0xFF142C2B),
                          height: 1.13,
                        ),
                      ),
                      SizedBox(height: compact ? 8 : 12),
                      const Text(
                        'Explore the proposed app UI with synthetic demo data. No account or payment is connected.',
                        style: TextStyle(
                          color: Color(0xFF425D5A),
                          fontSize: 15,
                          height: 1.28,
                        ),
                      ),
                      SizedBox(height: compact ? 10 : 20),
                      Container(
                        padding: EdgeInsets.all(compact ? 10 : 14),
                        decoration: BoxDecoration(
                          color: const Color(0xFFE4EDEA),
                          borderRadius: BorderRadius.circular(12),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            if (!compact)
                              const Text(
                                'DEMO TOUR',
                                style: TextStyle(
                                  fontSize: 12,
                                  fontWeight: FontWeight.w700,
                                  letterSpacing: .6,
                                  color: Color(0xFF425D5A),
                                ),
                              ),
                            if (!compact) const SizedBox(height: 8),
                            Semantics(
                              liveRegion: true,
                              child: Text(
                                captions[step],
                                style: const TextStyle(
                                  color: Color(0xFF142C2B),
                                  fontSize: 15,
                                  fontWeight: FontWeight.w600,
                                  height: 1.28,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                      SizedBox(height: compact ? 8 : 12),
                      Wrap(
                        alignment: WrapAlignment.start,
                        crossAxisAlignment: WrapCrossAlignment.center,
                        spacing: 8,
                        runSpacing: 8,
                        children: [
                          FilledButton.icon(
                            key: const ValueKey('tour-play'),
                            onPressed: _toggleTour,
                            icon: Icon(
                              playing
                                  ? Icons.pause
                                  : step == captions.length - 1
                                  ? Icons.replay
                                  : Icons.play_arrow,
                            ),
                            label: Text(
                              playing
                                  ? 'Simamisha'
                                  : step == captions.length - 1
                                  ? 'Rudia maelekezo'
                                  : 'Endelea',
                            ),
                          ),
                          if (step < captions.length - 1)
                            OutlinedButton(
                              onPressed: _skip,
                              child: const Text('Ruka hadi mwisho'),
                            ),
                          Text(
                            '${step + 1}/${captions.length}',
                            style: const TextStyle(fontWeight: FontWeight.bold),
                          ),
                        ],
                      ),
                      SizedBox(height: compact ? 8 : 16),
                      const Text(
                        'DESIGN PREVIEW • sample data only',
                        style: TextStyle(
                          fontSize: 11,
                          color: Color(0xFF526B68),
                          letterSpacing: 1.1,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(width: separation),
                Expanded(
                  child: Row(
                    key: const ValueKey('desktop-tour-phones'),
                    mainAxisAlignment: MainAxisAlignment.end,
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      PhonePreview(
                        width: phoneWidth,
                        compactLabels: phoneWidth < 280,
                        landlord: false,
                        step: step,
                      ),
                      const SizedBox(width: phoneGap),
                      PhonePreview(
                        width: phoneWidth,
                        compactLabels: phoneWidth < 280,
                        landlord: true,
                        step: step,
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    backgroundColor: const Color(0xFFF1F7F5),
    body: SafeArea(
      child: LayoutBuilder(
        builder: (context, box) {
          final wide = box.maxWidth >= 900;
          if (wide) return _desktopShowcase(box);
          final w = (box.maxWidth - 32).clamp(260.0, 390.0).toDouble();
          return SingleChildScrollView(
            child: Center(
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 1100),
                child: Padding(
                  padding: EdgeInsets.symmetric(
                    horizontal: wide ? 32 : 16,
                    vertical: 32,
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.center,
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Image.asset(
                            DirectRentBranding.logoAsset,
                            width: 42,
                            height: 42,
                          ),
                          const SizedBox(width: 8),
                          const Text(
                            'DirectRent',
                            style: TextStyle(
                              fontSize: 24,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 22),
                      Text(
                        'Rental technology that works for both sides.',
                        textAlign: TextAlign.center,
                        style: TextStyle(
                          fontSize: wide ? 38 : 27,
                          fontWeight: FontWeight.w800,
                          color: const Color(0xFF142C2B),
                          height: 1.1,
                        ),
                      ),
                      const SizedBox(height: 12),
                      const Text(
                        'Explore the proposed app UI with synthetic demo data. No account or payment is connected.',
                        textAlign: TextAlign.center,
                        style: TextStyle(
                          color: Color(0xFF425D5A),
                          fontSize: 15,
                        ),
                      ),
                      const SizedBox(height: 16),
                      Semantics(
                        liveRegion: true,
                        child: Text(
                          captions[step],
                          textAlign: TextAlign.center,
                          style: const TextStyle(
                            color: Color(0xFF142C2B),
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                      const SizedBox(height: 8),
                      Wrap(
                        alignment: WrapAlignment.center,
                        crossAxisAlignment: WrapCrossAlignment.center,
                        spacing: 10,
                        runSpacing: 8,
                        children: [
                          FilledButton.icon(
                            key: const ValueKey('tour-play'),
                            onPressed: _toggleTour,
                            icon: Icon(
                              playing
                                  ? Icons.pause
                                  : step == captions.length - 1
                                  ? Icons.replay
                                  : Icons.play_arrow,
                            ),
                            label: Text(
                              playing
                                  ? 'Simamisha'
                                  : step == captions.length - 1
                                  ? 'Rudia maelekezo'
                                  : 'Endelea',
                            ),
                          ),
                          if (step < captions.length - 1)
                            OutlinedButton(
                              onPressed: _skip,
                              child: const Text('Ruka hadi mwisho'),
                            ),
                          Text(
                            '${step + 1}/${captions.length}',
                            style: const TextStyle(fontWeight: FontWeight.bold),
                          ),
                        ],
                      ),
                      const SizedBox(height: 26),
                      if (wide)
                        Row(
                          mainAxisAlignment: MainAxisAlignment.center,
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            PhonePreview(width: w, landlord: false, step: step),
                            const SizedBox(width: 32),
                            PhonePreview(width: w, landlord: true, step: step),
                          ],
                        )
                      else
                        Column(
                          children: [
                            PhonePreview(width: w, landlord: false, step: step),
                            const SizedBox(height: 24),
                            PhonePreview(width: w, landlord: true, step: step),
                          ],
                        ),
                      const SizedBox(height: 24),
                      const Text(
                        'DESIGN PREVIEW • sample data only',
                        style: TextStyle(
                          fontSize: 11,
                          color: Color(0xFF526B68),
                          letterSpacing: 1.4,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          );
        },
      ),
    ),
  );
}

class PhonePreview extends StatelessWidget {
  const PhonePreview({
    super.key,
    required this.width,
    this.compactLabels = false,
    required this.landlord,
    required this.step,
  });
  final int step;
  final double width;
  final bool landlord;
  final bool compactLabels;
  @override
  Widget build(BuildContext context) => SizedBox(
    width: width,
    child: Column(
      children: [
        if (compactLabels)
          SizedBox(
            height: 55,
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Text(
                  landlord ? 'For landlords' : 'For tenants',
                  textAlign: TextAlign.center,
                  maxLines: 1,
                  style: const TextStyle(
                    fontSize: 15.5,
                    fontWeight: FontWeight.w800,
                    color: Color(0xFF142C2B),
                  ),
                ),
                const SizedBox(height: 3),
                Text(
                  landlord
                      ? 'Manage your rental business'
                      : 'Find and manage your home',
                  textAlign: TextAlign.center,
                  maxLines: 2,
                  style: const TextStyle(
                    fontSize: 12,
                    height: 1.15,
                    color: Color(0xFF425D5A),
                  ),
                ),
              ],
            ),
          )
        else ...[
          Text(
            landlord ? 'For landlords' : 'For tenants',
            style: const TextStyle(
              fontSize: 19,
              fontWeight: FontWeight.w800,
              color: Color(0xFF142C2B),
            ),
          ),
          const SizedBox(height: 5),
          Text(
            landlord
                ? 'Manage your rental business'
                : 'Find and manage your home',
            style: const TextStyle(color: Color(0xFF425D5A)),
          ),
        ],
        SizedBox(height: compactLabels ? 7 : 14),
        Container(
          height: (width - 14) * 740 / 360 + 14,
          padding: const EdgeInsets.all(7),
          decoration: BoxDecoration(
            color: const Color(0xFF122B2C),
            borderRadius: BorderRadius.circular(32),
            boxShadow: const [
              BoxShadow(
                color: Color(0x330F302D),
                blurRadius: 26,
                offset: Offset(0, 12),
              ),
            ],
          ),
          child: ClipRRect(
            borderRadius: BorderRadius.circular(25),
            child: LayoutBuilder(
              builder: (context, box) {
                // Native app uses a 360 logical-pixel viewport; scale the
                // preview rather than reflow its two-column dashboard cards.
                const phoneWidth = 360.0;
                const phoneHeight = 740.0;
                return FittedBox(
                  fit: BoxFit.contain,
                  child: SizedBox(
                    width: phoneWidth,
                    height: phoneHeight,
                    child: MediaQuery(
                      data: MediaQuery.of(context).copyWith(
                        size: const Size(phoneWidth, phoneHeight),
                        padding: EdgeInsets.zero,
                        viewPadding: EdgeInsets.zero,
                        viewInsets: EdgeInsets.zero,
                      ),
                      child: AnimatedSwitcher(
                        duration: const Duration(milliseconds: 350),
                        child: !landlord && step >= 4
                            ? SearchJourney(
                                key: ValueKey(
                                  step >= 6 && step <= 10
                                      ? 'detail-tour'
                                      : 'search-$step',
                                ),
                                step: step,
                              )
                            : step >= 3
                            ? DemoDashboard(
                                key: const ValueKey('dashboard'),
                                landlord: landlord,
                              )
                            : TourLogin(
                                key: ValueKey('tour-$step'),
                                landlord: landlord,
                                step: step,
                              ),
                      ),
                    ),
                  ),
                );
              },
            ),
          ),
        ),
      ],
    ),
  );
}

// Visual instructions, not an authentication form. No text input, credentials,
// OTP, API calls or account creation are possible.
class TourLogin extends StatelessWidget {
  const TourLogin({super.key, required this.landlord, required this.step});
  final bool landlord;
  final int step;
  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final role = landlord ? 'Mwenye nyumba' : 'Mpangaji';
    Widget illustrativeField(
      String label,
      String value,
      IconData icon, {
      bool focus = false,
    }) => Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
      decoration: BoxDecoration(
        color: colors.surface,
        borderRadius: BorderRadius.circular(13),
        border: Border.all(
          color: focus ? colors.primary : colors.outlineVariant,
          width: focus ? 2 : 1,
        ),
      ),
      child: Row(
        children: [
          Icon(icon, size: 21, color: colors.primary),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  label,
                  style: TextStyle(
                    fontSize: 12,
                    color: colors.onSurfaceVariant,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  value,
                  style: const TextStyle(
                    fontSize: 14,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
    return Scaffold(
      backgroundColor: Theme.of(context).scaffoldBackgroundColor,
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const SizedBox(height: 14),
            Center(
              child: Image.asset(
                DirectRentBranding.logoAsset,
                width: 92,
                height: 80,
                fit: BoxFit.contain,
              ),
            ),
            const SizedBox(height: 15),
            Text(
              'Karibu tena',
              textAlign: TextAlign.center,
              style: Theme.of(
                context,
              ).textTheme.headlineMedium?.copyWith(fontWeight: FontWeight.w800),
            ),
            const SizedBox(height: 8),
            Text(
              'Ingia kusimamia shughuli zako za upangaji.',
              textAlign: TextAlign.center,
              style: TextStyle(color: colors.onSurfaceVariant, height: 1.4),
            ),
            const SizedBox(height: 16),
            Center(
              child: Chip(
                label: Text('$role • DEMO'),
                backgroundColor: colors.primaryContainer,
              ),
            ),
            const SizedBox(height: 16),
            Row(
              children: [
                Expanded(
                  child: Container(
                    padding: const EdgeInsets.symmetric(vertical: 13),
                    decoration: BoxDecoration(
                      color: colors.primaryContainer,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: colors.primary),
                    ),
                    child: const Text(
                      'Barua pepe',
                      textAlign: TextAlign.center,
                    ),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Container(
                    padding: const EdgeInsets.symmetric(vertical: 13),
                    decoration: BoxDecoration(
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: colors.outlineVariant),
                    ),
                    child: const Text('Simu', textAlign: TextAlign.center),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 16),
            illustrativeField(
              'Barua pepe',
              step == 0
                  ? 'Barua pepe yako'
                  : landlord
                  ? 'landlord@example.invalid'
                  : 'tenant@example.invalid',
              Icons.mail_outline,
              focus: step == 1,
            ),
            const SizedBox(height: 12),
            illustrativeField(
              'Nenosiri',
              step == 0 ? 'Nenosiri lako' : '••••••••',
              Icons.lock_outline,
              focus: step == 1,
            ),
            const SizedBox(height: 10),
            Align(
              alignment: Alignment.centerRight,
              child: Text(
                'Umesahau nenosiri?',
                style: TextStyle(color: colors.primary),
              ),
            ),
            const SizedBox(height: 16),
            Container(
              padding: const EdgeInsets.symmetric(vertical: 16),
              decoration: BoxDecoration(
                color: colors.primary,
                borderRadius: BorderRadius.circular(14),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  if (step == 2) ...[
                    const Icon(
                      Icons.check_circle_outline,
                      size: 19,
                      color: Colors.white,
                    ),
                    const SizedBox(width: 8),
                  ],
                  Text(
                    step == 2 ? 'Unaingizwa…' : 'Ingia',
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 16,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 18),
            Container(
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: colors.surfaceContainerHighest,
                borderRadius: BorderRadius.circular(12),
              ),
              child: Text(
                step == 0
                    ? 'Huna akaunti? Fungua akaunti na uchague $role.'
                    : step == 1
                    ? 'Taarifa hizi ni za mfano. Usitumie nenosiri halisi hapa.'
                    : 'Mfumo halisi hufungua dashboard kulingana na aina ya akaunti.',
                textAlign: TextAlign.center,
                style: TextStyle(color: colors.onSurfaceVariant, fontSize: 12),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class DemoDashboard extends StatefulWidget {
  const DemoDashboard({super.key, required this.landlord});
  final bool landlord;
  @override
  State<DemoDashboard> createState() => _DemoDashboardState();
}

class _DemoDashboardState extends State<DemoDashboard> {
  int tab = 0;
  void select(int n) => setState(() => tab = n);
  void notice(String text) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text('$text — demo only'),
        duration: const Duration(seconds: 2),
      ),
    );
  }

  Widget section(String s) => Text(
    s,
    style: const TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
  );
  Widget logo() =>
      Image.asset(DirectRentBranding.logoAsset, fit: BoxFit.contain);
  static const homes = [
    Listing(
      title: 'Nyumba ya mfano',
      approximateLocation: 'Kigamboni, Dar es Salaam',
      imageUrl: 'assets/demo/kigamboni.jpg',
      price: 250000,
      bedrooms: 2,
      bathrooms: 1,
    ),
    Listing(
      title: 'Makazi ya mfano',
      approximateLocation: 'Temeke, Dar es Salaam',
      imageUrl: 'assets/demo/temeke.jpg',
      price: 180000,
      bedrooms: 1,
      bathrooms: 1,
    ),
  ];
  Widget homeCards() => TenantHomes(
    listings: homes,
    sw: true,
    url: (path) => path ?? '',
    onAll: () => select(1),
    onSelect: (item) => notice(item.title),
  );
  Widget home() => HomeDashboardBody(
    onRefresh: () async {},
    children: [
      if (widget.landlord)
        LandlordOverview(
          sw: true,
          brand: 'DirectRent Mwenye Nyumba',
          logo: logo(),
          listings: 3,
          available: 2,
          occupied: 4,
          occupancy: 67,
          full: 0,
          pending: 1,
          repairs: 0,
          plans: 1,
          balance: 'TZS 0',
          add: () => notice('Add listing'),
          tenants: () => notice('My tenants'),
          inventory: () => select(1),
          requests: () => select(2),
          payments: () => select(3),
          disputes: () => notice('Migogoro'),
          planning: () => notice('Future vacancy planning'),
          account: () => select(4),
        )
      else ...[
        TenantSearchBanner(
          logo: logo(),
          welcome: 'Karibu DirectRent',
          search: 'Tafuta nyumba',
          onTap: () => select(1),
        ),
        const SizedBox(height: 12),
        homeCards(),
        const SizedBox(height: 14),
        Material(
          color: Theme.of(context).colorScheme.surface,
          clipBehavior: Clip.antiAlias,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(14),
            side: BorderSide(
              color: Theme.of(context).colorScheme.outlineVariant,
            ),
          ),
          child: ListTile(
            onTap: () => select(1),
            leading: Icon(
              Icons.home_work_outlined,
              color: Theme.of(context).colorScheme.primary,
            ),
            title: const Text(
              'Huna upangaji unaoendelea',
              style: TextStyle(fontWeight: FontWeight.w600),
            ),
            trailing: const Icon(Icons.chevron_right),
          ),
        ),
        const SizedBox(height: 24),
        Text(
          'Huduma za Haraka',
          style: Theme.of(
            context,
          ).textTheme.titleLarge?.copyWith(fontWeight: FontWeight.bold),
        ),
        const SizedBox(height: 12),
        TenantActions(
          actions: [
            ('Kutazama nyumba', Icons.visibility_outlined, () => select(2)),
            ('Malipo', Icons.payments_outlined, () => select(3)),
            ('Matengenezo', Icons.build_outlined, () => notice('Matengenezo')),
            (
              'Mipango ya kuhama',
              Icons.event_note_outlined,
              () => notice('Mipango ya kuhama'),
            ),
            ('Migogoro', Icons.gavel_outlined, () => notice('Migogoro')),
            ('Akaunti', Icons.person_outline, () => select(4)),
          ],
        ),
      ],
    ],
  );
  Widget tabsBody() => HomeDashboardBody(
    onRefresh: () async {},
    children: [
      section(
        tab == 1
            ? (widget.landlord ? 'Nyumba zangu' : 'Gundua nyumba')
            : tab == 2
            ? 'Maombi ya kutazama nyumba'
            : tab == 3
            ? 'Malipo'
            : 'Akaunti',
      ),
      const SizedBox(height: 14),
      if (tab == 1 && !widget.landlord)
        homeCards()
      else ...[
        HomeDashboardCard(
          title: tab == 1
              ? '3 demo listings'
              : tab == 2
              ? '2 sample requests'
              : tab == 3
              ? 'No real transactions'
              : 'Demo account',
          subtitle:
              'Preview data only. Actions do not contact DirectRent services.',
          icon: tab == 1
              ? Icons.apartment
              : tab == 2
              ? Icons.visibility_outlined
              : tab == 3
              ? Icons.payments_outlined
              : Icons.person_outline,
          onTap: () => notice('Demo action'),
        ),
      ],
      const SizedBox(height: 16),
      OutlinedButton(
        onPressed: () => select(0),
        child: const Text('Rudi kwenye muhtasari'),
      ),
    ],
  );
  @override
  Widget build(BuildContext context) => Scaffold(
    backgroundColor: Theme.of(context).colorScheme.surface,
    appBar: AppBar(
      title: Text(widget.landlord ? 'Muhtasari' : 'Nyumbani'),
      actions: [
        IconButton(
          onPressed: () => notice('Kitambulisho cha mfano'),
          icon: const Icon(Icons.badge_outlined),
          tooltip: 'Kitambulisho cha mfano',
        ),
        if (!widget.landlord)
          IconButton(
            onPressed: () => select(4),
            icon: const Icon(Icons.person_outline),
            tooltip: 'Demo account',
          ),
        IconButton(
          onPressed: () => notice('Demo notifications'),
          icon: const Icon(Icons.notifications_none),
          tooltip: 'Demo notifications',
        ),
        if (widget.landlord)
          IconButton(
            onPressed: () => select(0),
            icon: const Icon(Icons.refresh),
            tooltip: 'Onyesha upya',
          ),
      ],
    ),
    body: tab == 0 ? home() : tabsBody(),
    bottomNavigationBar: SizedBox(
      height: 65,
      child: NavigationBar(
        selectedIndex: tab,
        onDestinationSelected: select,
        labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
        destinations: [
          const NavigationDestination(
            icon: Icon(Icons.dashboard_outlined),
            label: 'Nyumbani',
          ),
          NavigationDestination(
            icon: Icon(widget.landlord ? Icons.apartment : Icons.search),
            label: widget.landlord ? 'Nyumba' : 'Tafuta',
          ),
          NavigationDestination(
            icon: const Icon(Icons.visibility_outlined),
            label: 'Maombi',
          ),
          const NavigationDestination(
            icon: Icon(Icons.payments_outlined),
            label: 'Malipo',
          ),
          const NavigationDestination(
            icon: Icon(Icons.person_outline),
            label: 'Akaunti',
          ),
        ],
      ),
    ),
  );
}
