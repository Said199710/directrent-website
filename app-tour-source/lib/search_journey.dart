import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';

/// Read-only recreation of the real tenant search, listing details and
/// viewing request screens. Every value is a fixture; no network or account
/// services, editable fields, location permission or real request submission.
class SearchJourney extends StatelessWidget {
  const SearchJourney({super.key, required this.step});
  final int step;

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    if (step >= 6 && step <= 10) return _ListingTour(step: step);
    return Scaffold(
      backgroundColor: scheme.surface,
      appBar: AppBar(
        leading: step >= 6 ? const Icon(Icons.arrow_back) : null,
        title: Text(step < 6 ? 'Tafuta nyumba' : 'Maombi'),
      ),
      body: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16),
        child: Column(
          children: [
            Container(
              key: const ValueKey('demo-only-banner'),
              width: double.infinity,
              margin: const EdgeInsets.only(bottom: 12),
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
              decoration: BoxDecoration(
                color: scheme.primaryContainer,
                borderRadius: BorderRadius.circular(10),
              ),
              child: const Text(
                'DEMO • Taarifa za mfano tu',
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
              ),
            ),
            Expanded(
              child: SingleChildScrollView(
                child: step < 6
                    ? _SearchResults(showResults: step == 5)
                    : const _PendingRequest(),
              ),
            ),
          ],
        ),
      ),
      bottomNavigationBar: _DemoNav(selectedIndex: step >= 11 ? 2 : 1),
    );
  }
}

class _DemoNav extends StatelessWidget {
  const _DemoNav({required this.selectedIndex});
  final int selectedIndex;

  @override
  Widget build(BuildContext context) => SizedBox(
    height: 65,
    child: NavigationBar(
      selectedIndex: selectedIndex,
      labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
      destinations: const [
        NavigationDestination(
          icon: Icon(Icons.dashboard_outlined),
          label: 'Nyumbani',
        ),
        NavigationDestination(icon: Icon(Icons.search), label: 'Tafuta'),
        NavigationDestination(
          icon: Icon(Icons.visibility_outlined),
          label: 'Maombi',
        ),
        NavigationDestination(
          icon: Icon(Icons.payments_outlined),
          label: 'Malipo',
        ),
        NavigationDestination(
          icon: Icon(Icons.person_outline),
          label: 'Akaunti',
        ),
      ],
    ),
  );
}

class _SearchResults extends StatelessWidget {
  const _SearchResults({required this.showResults});
  final bool showResults;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final scheme = theme.colorScheme;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(
          'Tafuta makazi yako',
          style: theme.textTheme.headlineSmall?.copyWith(
            fontWeight: FontWeight.w800,
          ),
        ),
        const SizedBox(height: 6),
        Text(
          'Chagua eneo na upate nyumba inayokufaa.',
          style: TextStyle(color: scheme.onSurfaceVariant),
        ),
        const SizedBox(height: 16),
        _OutlineCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              _DemoField(
                label: 'Eneo',
                value: 'Kigamboni',
                icon: Icons.search,
                focus: !showResults,
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  Icon(Icons.tune, size: 18, color: scheme.primary),
                  const SizedBox(width: 8),
                  Text(
                    'Vichujio zaidi',
                    style: TextStyle(
                      color: scheme.primary,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              const _DemoButton(label: 'Onyesha nyumba', icon: Icons.search),
            ],
          ),
        ),
        const SizedBox(height: 16),
        if (showResults) ...[
          Row(
            children: [
              Expanded(
                child: Text(
                  'Gundua nyumba',
                  style: theme.textTheme.titleLarge?.copyWith(
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
              const Chip(label: Text('Matokeo 1')),
            ],
          ),
          const SizedBox(height: 7),
          const _ExampleListing(),
        ] else ...[
          const _OutlineCard(
            child: Text(
              'Mfano: mpangaji anaandika Kigamboni, kisha anachagua Onyesha nyumba.',
            ),
          ),
        ],
      ],
    );
  }
}

class _ExampleListing extends StatelessWidget {
  const _ExampleListing();

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return _OutlineCard(
      padding: EdgeInsets.zero,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const _HouseIllustration(height: 145),
          Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'TZS 250,000',
                  style: TextStyle(
                    fontSize: 22,
                    fontWeight: FontWeight.w800,
                    color: scheme.primary,
                  ),
                ),
                const SizedBox(height: 6),
                const Text(
                  'Nyumba ya mfano',
                  style: TextStyle(fontSize: 17, fontWeight: FontWeight.bold),
                ),
                const SizedBox(height: 6),
                const Row(
                  children: [
                    Icon(Icons.location_on_outlined, size: 18),
                    SizedBox(width: 5),
                    Expanded(child: Text('Kigamboni, Dar es Salaam')),
                  ],
                ),
                const SizedBox(height: 8),
                const Wrap(
                  spacing: 6,
                  children: [_Tag('Vyumba 2'), _Tag('Bafu 1')],
                ),
                const SizedBox(height: 10),
                const _Verified(),
                const SizedBox(height: 10),
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        'Angalia nyumba',
                        style: TextStyle(
                          color: scheme.primary,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                    Icon(Icons.arrow_forward, color: scheme.primary),
                  ],
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

/// Approved *design concept* reflected in the tour only. The real app
/// continues to use its existing screens. The scroll is presentation-only.
class _ListingTour extends StatefulWidget {
  const _ListingTour({required this.step});
  final int step;
  @override
  State<_ListingTour> createState() => _ListingTourState();
}

class _ListingTourState extends State<_ListingTour> {
  final _scroll = ScrollController();
  final _features = GlobalKey();
  final _location = GlobalKey();

  @override
  void didUpdateWidget(covariant _ListingTour oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.step == 7 || widget.step == 8) {
      final key = widget.step == 7 ? _features : _location;
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!mounted || !_scroll.hasClients) return;
        final object = key.currentContext?.findRenderObject();
        if (object == null) return;
        final viewport = RenderAbstractViewport.of(object);
        final offset = viewport
            .getOffsetToReveal(object, 0)
            .offset
            .clamp(0.0, _scroll.position.maxScrollExtent)
            .toDouble();
        _scroll.animateTo(
          offset,
          duration: const Duration(milliseconds: 650),
          curve: Curves.easeInOutCubic,
        );
      });
    }
  }

  @override
  void dispose() {
    _scroll.dispose();
    super.dispose();
  }

  Widget section(String title, {Key? key}) => Padding(
    key: key,
    padding: const EdgeInsets.only(top: 16, bottom: 10),
    child: Text(
      title,
      style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800),
    ),
  );

  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Stack(
      children: [
        Scaffold(
          backgroundColor: const Color(0xFFF5F7FA),
          appBar: AppBar(
            leading: const Icon(Icons.arrow_back),
            title: const Text('Maelezo ya nyumba'),
          ),
          body: Column(
            children: [
              Container(
                width: double.infinity,
                margin: const EdgeInsets.fromLTRB(16, 6, 16, 8),
                padding: const EdgeInsets.all(8),
                decoration: BoxDecoration(
                  color: scheme.primaryContainer,
                  borderRadius: BorderRadius.circular(10),
                ),
                child: const Text(
                  'DEMO • Muonekano mpya unaopendekezwa',
                  textAlign: TextAlign.center,
                  style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700),
                ),
              ),
              Expanded(
                child: SingleChildScrollView(
                  key: const ValueKey('listing-details-scroll'),
                  controller: _scroll,
                  padding: const EdgeInsets.fromLTRB(16, 4, 16, 16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      const Text(
                        'Nyumba ya mfano',
                        style: TextStyle(
                          fontSize: 23,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      const SizedBox(height: 4),
                      const Row(
                        children: [
                          Icon(Icons.location_on_outlined, size: 16),
                          SizedBox(width: 6),
                          Expanded(child: Text('Kigamboni, Dar es Salaam')),
                        ],
                      ),
                      const SizedBox(height: 5),
                      Text(
                        'TZS 250,000 / mwezi',
                        style: TextStyle(
                          color: scheme.primary,
                          fontSize: 21,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      const SizedBox(height: 6),
                      const _Verified(),
                      section('Video ya nyumba'),
                      const _VideoPoster(),
                      section('Picha za nyumba'),
                      Row(
                        children: [
                          for (int i = 0; i < 3; i++) ...[
                            if (i > 0) const SizedBox(width: 6),
                            Expanded(
                              child: ClipRRect(
                                borderRadius: BorderRadius.circular(9),
                                child: Image.asset(
                                  'assets/demo/kigamboni.jpg',
                                  height: 48,
                                  fit: BoxFit.cover,
                                  alignment: i == 1
                                      ? Alignment.centerLeft
                                      : i == 2
                                      ? Alignment.centerRight
                                      : Alignment.center,
                                  semanticLabel: 'Picha ya mfano',
                                ),
                              ),
                            ),
                          ],
                        ],
                      ),
                      const SizedBox(height: 5),
                      const Text(
                        'Picha za mfano • 1 / 3',
                        style: TextStyle(
                          fontSize: 11,
                          color: Color(0xFF536176),
                        ),
                      ),
                      section('Vipengele vya nyumba', key: _features),
                      const Wrap(
                        spacing: 8,
                        runSpacing: 3,
                        children: [
                          _Tag('Vyumba 2'),
                          _Tag('Bafu 1'),
                          _Tag('Nyumba'),
                          _Tag('Parking'),
                        ],
                      ),
                      section('Uaminifu na ukadiriaji'),
                      Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Expanded(
                            child: _OutlineCard(
                              padding: const EdgeInsets.all(10),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  const Text(
                                    'Mwenye nyumba',
                                    style: TextStyle(
                                      fontWeight: FontWeight.w700,
                                      fontSize: 12,
                                    ),
                                  ),
                                  const SizedBox(height: 8),
                                  Text(
                                    'Trusted (mfano)',
                                    style: TextStyle(
                                      color: Colors.green.shade800,
                                      fontWeight: FontWeight.w800,
                                    ),
                                  ),
                                  const Text(
                                    'Ukadiriaji wa mwenye nyumba',
                                    style: TextStyle(fontSize: 11),
                                  ),
                                ],
                              ),
                            ),
                          ),
                          const SizedBox(width: 8),
                          const Expanded(
                            child: _OutlineCard(
                              padding: EdgeInsets.all(10),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    'Nyumba hii',
                                    style: TextStyle(
                                      fontWeight: FontWeight.w700,
                                      fontSize: 12,
                                    ),
                                  ),
                                  SizedBox(height: 8),
                                  Text(
                                    '☆☆☆☆☆',
                                    style: TextStyle(color: Color(0xFFA26600)),
                                  ),
                                  Text(
                                    'Hakuna maoni bado',
                                    style: TextStyle(fontSize: 11),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        ],
                      ),
                      section('Maelezo'),
                      const Text(
                        'Nyumba ya mfano yenye vyumba viwili, sebule na jiko. Taarifa za onyesho tu.',
                      ),
                      section('Mahali ilipo', key: _location),
                      _OutlineCard(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Icon(Icons.lock_outline, color: scheme.primary),
                                const SizedBox(width: 8),
                                const Expanded(
                                  child: Text(
                                    'Eneo kamili limefungwa',
                                    style: TextStyle(
                                      fontWeight: FontWeight.w800,
                                    ),
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 8),
                            const Text(
                              'Eneo kamili linapatikana baada ya mwenye nyumba kukubali ombi lako.',
                            ),
                            const SizedBox(height: 12),
                            Center(
                              child: Text(
                                'Fungua eneo kamili',
                                style: TextStyle(
                                  color: scheme.primary,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                      section('Malipo ya upangishaji'),
                      _OutlineCard(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Icon(
                                  Icons.payments_outlined,
                                  color: scheme.primary,
                                ),
                                const SizedBox(width: 8),
                                const Text(
                                  'Njia za malipo',
                                  style: TextStyle(fontWeight: FontWeight.w800),
                                ),
                              ],
                            ),
                            const SizedBox(height: 8),
                            const Text(
                              'Kagua invoice na gharama kabla ya kuthibitisha.',
                            ),
                            const SizedBox(height: 12),
                            Center(
                              child: Text(
                                'Fanya malipo',
                                style: TextStyle(
                                  color: scheme.primary,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                      section('Maoni ya karibuni'),
                      const Text('Hakuna maoni ya nyumba hii bado.'),
                    ],
                  ),
                ),
              ),
              Container(
                color: scheme.surface,
                padding: const EdgeInsets.fromLTRB(16, 8, 16, 6),
                child: const _DemoButton(
                  label: 'Omba kutazama nyumba',
                  icon: Icons.visibility_outlined,
                ),
              ),
            ],
          ),
          bottomNavigationBar: const _DemoNav(selectedIndex: 1),
        ),
        if (widget.step == 9)
          Positioned.fill(
            child: ColoredBox(
              color: const Color(0x88000000),
              child: Center(
                child: Container(
                  key: const ValueKey('request-dialog'),
                  margin: const EdgeInsets.all(22),
                  padding: const EdgeInsets.all(20),
                  decoration: BoxDecoration(
                    color: scheme.surface,
                    borderRadius: BorderRadius.circular(24),
                  ),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      const Text(
                        'Omba kutazama nyumba',
                        style: TextStyle(
                          fontSize: 20,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                      const SizedBox(height: 8),
                      Text(
                        'DEMO • Hakuna ombi halisi',
                        style: TextStyle(color: scheme.primary, fontSize: 12),
                      ),
                      const SizedBox(height: 12),
                      const _DemoField(
                        label: 'Tarehe',
                        value: 'Kesho (mfano)',
                        icon: Icons.calendar_today_outlined,
                      ),
                      const SizedBox(height: 10),
                      const _DemoField(
                        label: 'Muda',
                        value: '10:00 asubuhi',
                        icon: Icons.access_time,
                      ),
                      const SizedBox(height: 10),
                      const _DemoField(
                        label: 'Ujumbe (si lazima)',
                        value: 'Ningependa kuja kuitazama.',
                        icon: Icons.message_outlined,
                      ),
                      const SizedBox(height: 14),
                      Row(
                        children: [
                          const Expanded(
                            child: Text(
                              'Ghairi',
                              textAlign: TextAlign.center,
                              style: TextStyle(fontWeight: FontWeight.w700),
                            ),
                          ),
                          const Expanded(
                            child: _DemoButton(
                              label: 'Tuma ombi',
                              icon: Icons.send_outlined,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ),
        if (widget.step == 10)
          Positioned(
            left: 14,
            right: 14,
            bottom: 134,
            child: Material(
              key: const ValueKey('submitted-still-details'),
              color: const Color(0xFF25384B),
              borderRadius: BorderRadius.circular(12),
              child: const Padding(
                padding: EdgeInsets.all(12),
                child: Text(
                  'Mfano: ombi limetumwa. Bado uko kwenye maelezo ya nyumba; bonyeza Maombi ukitaka kukagua status.',
                  style: TextStyle(
                    color: Colors.white,
                    fontWeight: FontWeight.w600,
                    fontSize: 12,
                  ),
                ),
              ),
            ),
          ),
      ],
    );
  }
}

/// Placeholder poster, not a real property video. The new UI deliberately
/// keeps the video compact; a natural image illustrates its position.
class _VideoPoster extends StatelessWidget {
  const _VideoPoster();
  @override
  Widget build(BuildContext context) => ClipRRect(
    borderRadius: BorderRadius.circular(15),
    child: SizedBox(
      height: 142,
      width: double.infinity,
      child: Stack(
        fit: StackFit.expand,
        children: [
          Image.asset(
            'assets/demo/kigamboni.jpg',
            fit: BoxFit.cover,
            semanticLabel: 'Picha ya video ya mfano',
          ),
          const ColoredBox(color: Color(0x33000000)),
          const Center(
            child: CircleAvatar(
              radius: 24,
              backgroundColor: Colors.white,
              child: Icon(Icons.play_arrow, color: Color(0xFF1254BA), size: 33),
            ),
          ),
          Positioned(
            top: 8,
            left: 8,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
              decoration: BoxDecoration(
                color: const Color(0xAA143044),
                borderRadius: BorderRadius.circular(6),
              ),
              child: const Text(
                'Preview ya video',
                style: TextStyle(color: Colors.white, fontSize: 11),
              ),
            ),
          ),
        ],
      ),
    ),
  );
}

class _PendingRequest extends StatelessWidget {
  const _PendingRequest();

  Widget card({
    required String name,
    required String area,
    required String imagePath,
    required bool approved,
  }) {
    final color = approved ? const Color(0xFF167B48) : const Color(0xFF945500);
    return _OutlineCard(
      padding: const EdgeInsets.all(12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              ClipRRect(
                borderRadius: BorderRadius.circular(9),
                child: Image.asset(
                  imagePath,
                  width: 64,
                  height: 48,
                  fit: BoxFit.cover,
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      name,
                      style: const TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                    Text(area, style: const TextStyle(fontSize: 12)),
                  ],
                ),
              ),
            ],
          ),
          const SizedBox(height: 9),
          Row(
            children: [
              Expanded(
                child: Text(
                  approved ? 'Ombi la mfano #002' : 'Ombi la mfano #001',
                  style: const TextStyle(fontSize: 11),
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 5),
                decoration: BoxDecoration(
                  color: color.withValues(alpha: .10),
                  borderRadius: BorderRadius.circular(20),
                ),
                child: Text(
                  approved ? 'LIMEKUBALIWA' : 'INASUBIRI',
                  style: TextStyle(
                    color: color,
                    fontSize: 10,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: 11),
          Row(
            children: [
              const Icon(Icons.calendar_today_outlined, size: 17),
              const SizedBox(width: 8),
              Text(approved ? 'Kesho • 2:00 PM' : 'Kesho • 10:00 AM'),
            ],
          ),
          const SizedBox(height: 9),
          Row(
            children: [
              const Icon(Icons.chat_bubble_outline, size: 17),
              const SizedBox(width: 8),
              Expanded(
                child: Text(
                  approved ? 'Hakuna ujumbe' : 'Ningependa kuja kuitazama.',
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          Container(
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: color.withValues(alpha: .09),
              borderRadius: BorderRadius.circular(10),
            ),
            child: Text(
              approved
                  ? 'Mwenye nyumba amekubali ombi (mfano).'
                  : 'Inasubiri idhini ya mwenye nyumba',
              style: TextStyle(
                color: color,
                fontWeight: FontWeight.w700,
                fontSize: 12,
              ),
            ),
          ),
          if (approved) ...[
            const SizedBox(height: 8),
            const _DemoButton(
              label: 'Eneo kamili',
              icon: Icons.lock_open_outlined,
            ),
            const SizedBox(height: 6),
            const _DemoButton(label: 'Fungua chat', icon: Icons.chat_outlined),
          ],
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      const Text(
        'Maombi ya kutazama nyumba',
        style: TextStyle(fontSize: 21, fontWeight: FontWeight.w800),
      ),
      const SizedBox(height: 5),
      const Text(
        'Maombi 2 ya mfano',
        style: TextStyle(color: Color(0xFF536176)),
      ),
      const SizedBox(height: 12),
      card(
        name: 'Nyumba ya mfano',
        area: 'Kigamboni',
        imagePath: 'assets/demo/kigamboni.jpg',
        approved: false,
      ),
      const SizedBox(height: 12),
      card(
        name: 'Makazi ya mfano',
        area: 'Temeke',
        imagePath: 'assets/demo/temeke.jpg',
        approved: true,
      ),
    ],
  );
}

class _OutlineCard extends StatelessWidget {
  const _OutlineCard({
    required this.child,
    this.padding = const EdgeInsets.all(14),
  });
  final Widget child;
  final EdgeInsets padding;
  @override
  Widget build(BuildContext context) => Container(
    padding: padding,
    clipBehavior: Clip.antiAlias,
    decoration: BoxDecoration(
      color: Theme.of(context).colorScheme.surface,
      borderRadius: BorderRadius.circular(20),
      border: Border.all(color: Theme.of(context).colorScheme.outlineVariant),
    ),
    child: child,
  );
}

class _DemoField extends StatelessWidget {
  const _DemoField({
    required this.label,
    required this.value,
    required this.icon,
    this.focus = false,
  });
  final String label, value;
  final IconData icon;
  final bool focus;
  @override
  Widget build(BuildContext context) {
    final scheme = Theme.of(context).colorScheme;
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(12),
        border: Border.all(
          color: focus ? scheme.primary : scheme.outlineVariant,
          width: focus ? 2 : 1,
        ),
      ),
      child: Row(
        children: [
          Icon(icon, color: scheme.primary),
          const SizedBox(width: 10),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  label,
                  style: TextStyle(
                    fontSize: 11,
                    color: scheme.onSurfaceVariant,
                  ),
                ),
                const SizedBox(height: 4),
                Text(
                  value,
                  style: const TextStyle(fontWeight: FontWeight.w600),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _DemoButton extends StatelessWidget {
  const _DemoButton({required this.label, required this.icon});
  final String label;
  final IconData icon;
  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 8),
    decoration: BoxDecoration(
      color: Theme.of(context).colorScheme.primary,
      borderRadius: BorderRadius.circular(14),
    ),
    child: Row(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        Icon(icon, color: Colors.white, size: 19),
        const SizedBox(width: 8),
        Flexible(
          child: Text(
            label,
            style: const TextStyle(
              color: Colors.white,
              fontWeight: FontWeight.bold,
            ),
            textAlign: TextAlign.center,
          ),
        ),
      ],
    ),
  );
}

class _Tag extends StatelessWidget {
  const _Tag(this.text);
  final String text;
  @override
  Widget build(BuildContext context) => Chip(
    label: Text(text, style: const TextStyle(fontSize: 12)),
    visualDensity: VisualDensity.compact,
  );
}

class _Verified extends StatelessWidget {
  const _Verified();
  @override
  Widget build(BuildContext context) => const Row(
    children: [
      Icon(Icons.verified, color: Color(0xFF1254BA), size: 20),
      SizedBox(width: 7),
      Expanded(
        child: Text(
          'Imehakikiwa na DirectRent (mfano)',
          style: TextStyle(
            color: Color(0xFF1254BA),
            fontWeight: FontWeight.w600,
            fontSize: 12,
          ),
        ),
      ),
    ],
  );
}

class _HouseIllustration extends StatelessWidget {
  const _HouseIllustration({required this.height});
  final double height;
  @override
  Widget build(BuildContext context) => ClipRRect(
    borderRadius: BorderRadius.circular(12),
    child: SizedBox(
      height: height,
      width: double.infinity,
      child: Stack(
        fit: StackFit.expand,
        children: [
          Image.asset(
            'assets/demo/kigamboni.jpg',
            fit: BoxFit.cover,
            semanticLabel: 'Picha ya nyumba iliyotengenezwa kwa demo',
          ),
          Positioned(
            bottom: 8,
            right: 8,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
              decoration: BoxDecoration(
                color: const Color(0xDDFFFFFF),
                borderRadius: BorderRadius.circular(8),
              ),
              child: const Text(
                'Picha ya mfano',
                style: TextStyle(fontSize: 11, fontWeight: FontWeight.w600),
              ),
            ),
          ),
        ],
      ),
    ),
  );
}
