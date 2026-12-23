import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import '../../listings/models/listing_model.dart';

class TenantSearchBanner extends StatelessWidget {
  const TenantSearchBanner(
      {super.key,
      required this.logo,
      required this.welcome,
      required this.search,
      required this.onTap});
  final Widget logo;
  final String welcome, search;
  final VoidCallback onTap;
  @override
  Widget build(BuildContext context) => Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(20),
          gradient: const LinearGradient(
              colors: [Color(0xff103c75), Color(0xff11645c)],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight)),
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Row(children: [
          Container(
              width: 44,
              height: 44,
              padding: const EdgeInsets.all(5),
              decoration: BoxDecoration(
                  color: Colors.white, borderRadius: BorderRadius.circular(12)),
              child: ExcludeSemantics(child: logo)),
          const SizedBox(width: 12),
          Expanded(
              child: Text(welcome,
                  style: const TextStyle(
                      fontSize: 20,
                      fontWeight: FontWeight.w700,
                      color: Colors.white))),
        ]),
        const SizedBox(height: 14),
        FilledButton(
            onPressed: onTap,
            key: const ValueKey('tenant-find'),
            style: FilledButton.styleFrom(
                backgroundColor: Colors.white,
                foregroundColor: const Color(0xff123d79),
                minimumSize: const Size(48, 48),
                padding:
                    const EdgeInsets.symmetric(vertical: 12, horizontal: 14),
                shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(12))),
            child: Row(children: [
              const Icon(Icons.search, size: 24),
              const SizedBox(width: 10),
              Expanded(
                  child: Text(search,
                      style: const TextStyle(
                          fontSize: 16, fontWeight: FontWeight.w700))),
              const Icon(Icons.chevron_right)
            ])),
      ]));
}

class TenantHomes extends StatelessWidget {
  const TenantHomes(
      {super.key,
      required this.listings,
      required this.sw,
      required this.url,
      required this.onAll,
      required this.onSelect});
  final List<Listing> listings;
  final bool sw;
  final String Function(String?) url;
  final VoidCallback onAll;
  final ValueChanged<Listing> onSelect;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final blue = Theme.of(context).brightness == Brightness.dark
        ? const Color(0xff96caff)
        : const Color(0xff1055ba);
    final money = NumberFormat('#,##0', 'en_US');
    Widget detail(IconData icon, String text, {Color? tint}) => Row(children: [
          Icon(icon, size: 16, color: tint ?? colors.onSurfaceVariant),
          const SizedBox(width: 5),
          Expanded(
              child: Text(text,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style:
                      TextStyle(fontSize: 13, color: colors.onSurfaceVariant))),
        ]);
    Widget amenity(IconData icon, int number, String label) => Semantics(
        label: '$number $label',
        excludeSemantics: true,
        child: Row(mainAxisSize: MainAxisSize.min, children: [
          Icon(icon, size: 18, color: colors.onSurfaceVariant),
          const SizedBox(width: 4),
          Text('$number')
        ]));
    Widget card(Listing item, double width) {
      final verified = item.verificationStatus == 'verified';
      final image = url(item.imageUrl);
      final placeholder = ColoredBox(
          color: colors.surfaceContainerHighest,
          child: Center(
              child: Icon(Icons.home_work_outlined,
                  size: 40, color: colors.onSurfaceVariant)));
      return SizedBox(
          width: width,
          child: Material(
              clipBehavior: Clip.antiAlias,
              color: colors.surface,
              shape: RoundedRectangleBorder(
                  side: BorderSide(color: colors.outlineVariant),
                  borderRadius: BorderRadius.circular(17)),
              child: InkWell(
                  onTap: () => onSelect(item),
                  child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Stack(children: [
                          SizedBox(
                              width: width,
                              height:
                                  (width * .45).clamp(120.0, 175.0).toDouble(),
                              child: image.isEmpty
                                  ? placeholder
                                  : Image.network(image,
                                      fit: BoxFit.cover,
                                      errorBuilder: (_, __, ___) =>
                                          placeholder)),
                          if (item.availableUnits > 0)
                            Positioned(
                                right: 10,
                                top: 10,
                                child: Container(
                                    padding: const EdgeInsets.symmetric(
                                        horizontal: 10, vertical: 5),
                                    decoration: BoxDecoration(
                                        color: const Color(0xffddf8e3),
                                        borderRadius:
                                            BorderRadius.circular(24)),
                                    child: Text(
                                        sw ? 'Inapatikana' : 'Available',
                                        style: const TextStyle(
                                            fontSize: 12,
                                            color: Color(0xff116431),
                                            fontWeight: FontWeight.w700)))),
                        ]),
                        Padding(
                            padding: const EdgeInsets.all(12),
                            child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(item.title,
                                      maxLines: 2,
                                      overflow: TextOverflow.ellipsis,
                                      style: const TextStyle(
                                          fontSize: 16,
                                          fontWeight: FontWeight.w700)),
                                  const SizedBox(height: 4),
                                  detail(Icons.location_on_outlined,
                                      item.approximateLocation),
                                  const SizedBox(height: 4),
                                  detail(
                                      verified
                                          ? Icons.verified
                                          : Icons.info_outline,
                                      verified
                                          ? (sw
                                              ? 'Imehakikiwa na DirectRent'
                                              : 'Verified by DirectRent')
                                          : (sw
                                              ? 'Bado haijahakikiwa'
                                              : 'Not yet verified'),
                                      tint: verified ? blue : null),
                                  const SizedBox(height: 8),
                                  SizedBox(
                                      width: double.infinity,
                                      child: Wrap(
                                          alignment: WrapAlignment.spaceBetween,
                                          crossAxisAlignment:
                                              WrapCrossAlignment.center,
                                          spacing: 10,
                                          runSpacing: 6,
                                          children: [
                                            Text(
                                                'TZS ${money.format(item.price)}',
                                                style: TextStyle(
                                                    color: blue,
                                                    fontSize: 17,
                                                    fontWeight:
                                                        FontWeight.w800)),
                                            Wrap(
                                                spacing: 12,
                                                runSpacing: 4,
                                                children: [
                                                  amenity(
                                                      Icons.bed_outlined,
                                                      item.bedrooms,
                                                      sw
                                                          ? 'Vyumba'
                                                          : 'Bedrooms'),
                                                  amenity(
                                                      Icons.bathtub_outlined,
                                                      item.bathrooms,
                                                      sw
                                                          ? 'Bafu'
                                                          : 'Bathrooms'),
                                                ]),
                                          ])),
                                ])),
                      ]))));
    }

    return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
      Wrap(
          alignment: WrapAlignment.spaceBetween,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            Text(sw ? 'Gundua nyumba' : 'Explore homes',
                style:
                    const TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
            TextButton(
                onPressed: onAll, child: Text(sw ? 'Ona zote' : 'View all')),
          ]),
      const SizedBox(height: 4),
      LayoutBuilder(builder: (_, box) {
        final width = listings.length == 1
            ? box.maxWidth.clamp(0.0, 430.0).toDouble()
            : (box.maxWidth * .82).clamp(230.0, 360.0).toDouble();
        return SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            key: const PageStorageKey('tenant-featured'),
            child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              for (int i = 0; i < listings.length; i++) ...[
                if (i != 0) const SizedBox(width: 12),
                card(listings[i], width),
              ]
            ]));
      }),
    ]);
  }
}

class TenantActions extends StatelessWidget {
  const TenantActions({super.key, required this.actions});
  final List<(String, IconData, VoidCallback)> actions;
  static const shades = [
    Colors.blue,
    Colors.deepPurple,
    Colors.deepOrange,
    Colors.teal,
    Colors.indigo,
    Colors.blue
  ];
  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final dark = Theme.of(context).brightness == Brightness.dark;
    Widget button(int i) {
      final (title, icon, tap) = actions[i];
      final accent = dark ? shades[i].shade200 : shades[i].shade800;
      return Material(
          color: colors.surface,
          clipBehavior: Clip.antiAlias,
          shape: RoundedRectangleBorder(
              side: BorderSide(color: colors.outlineVariant),
              borderRadius: BorderRadius.circular(14)),
          child: InkWell(
              onTap: tap,
              key: ValueKey('tenant-action-$i'),
              child: ConstrainedBox(
                  constraints: const BoxConstraints(minHeight: 58),
                  child: Padding(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 10, vertical: 10),
                      child: Row(children: [
                        Container(
                            width: 32,
                            height: 32,
                            decoration: BoxDecoration(
                                color: accent.withValues(alpha: 0.11),
                                borderRadius: BorderRadius.circular(10)),
                            child: Icon(icon, color: accent, size: 21)),
                        const SizedBox(width: 8),
                        Expanded(
                            child: Text(title,
                                style: const TextStyle(
                                    fontSize: 14,
                                    fontWeight: FontWeight.w600))),
                      ])))));
    }

    return LayoutBuilder(builder: (_, box) {
      final pair =
          box.maxWidth >= 310 * MediaQuery.textScalerOf(context).scale(14) / 14;
      return Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        for (int i = 0; i < actions.length; i += pair ? 2 : 1) ...[
          if (i != 0) const SizedBox(height: 10),
          if (pair && i + 1 < actions.length)
            IntrinsicHeight(
                child: Row(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                  Expanded(child: button(i)),
                  const SizedBox(width: 10),
                  Expanded(child: button(i + 1))
                ]))
          else
            button(i)
        ]
      ]);
    });
  }
}
