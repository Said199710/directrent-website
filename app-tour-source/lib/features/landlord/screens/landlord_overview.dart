import 'package:flutter/material.dart';

class LandlordOverview extends StatelessWidget {
  const LandlordOverview({
    super.key,
    required this.sw,
    required this.brand,
    required this.logo,
    required this.listings,
    required this.available,
    required this.occupied,
    required this.occupancy,
    required this.full,
    required this.pending,
    required this.repairs,
    required this.plans,
    required this.balance,
    required this.add,
    required this.tenants,
    required this.inventory,
    required this.requests,
    required this.payments,
    required this.disputes,
    required this.planning,
    required this.account,
  });

  final bool sw;
  final String brand, balance;
  final Widget logo;
  final int listings,
      available,
      occupied,
      occupancy,
      full,
      pending,
      repairs,
      plans;
  final VoidCallback add,
      tenants,
      inventory,
      requests,
      payments,
      disputes,
      planning,
      account;

  String t(String en, String kis) => sw ? kis : en;

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final colors = theme.colorScheme;
    final dark = theme.brightness == Brightness.dark;
    final blue = dark ? const Color(0xff92c3ff) : const Color(0xff1353a1);
    final line = colors.outlineVariant;
    final scale = MediaQuery.textScalerOf(context).scale(14) / 14;
    final stats = [
      ('$listings', t('Listings', 'Matangazo')),
      ('$available', t('Available', 'Zilizo wazi')),
      ('$occupied', t('Occupied', 'Zilizopangwa')),
      ('$occupancy%', t('Occupancy', 'Upangaji')),
    ];

    Widget heading(String label) => Padding(
      padding: const EdgeInsets.only(top: 20, bottom: 10),
      child: Semantics(
        header: true,
        child: Text(
          label,
          style: theme.textTheme.titleLarge?.copyWith(
            fontWeight: FontWeight.w700,
            fontSize: 19,
          ),
        ),
      ),
    );

    Widget metric(int i) => Expanded(
      child: Semantics(
        container: true,
        label: '${stats[i].$2} ${stats[i].$1}',
        excludeSemantics: true,
        child: Column(
          children: [
            Text(
              stats[i].$1,
              textAlign: TextAlign.center,
              style: const TextStyle(
                color: Colors.white,
                fontSize: 23,
                fontWeight: FontWeight.w700,
              ),
            ),
            Text(
              stats[i].$2,
              textAlign: TextAlign.center,
              style: const TextStyle(
                color: Colors.white,
                fontSize: 12,
                fontWeight: FontWeight.w500,
              ),
            ),
          ],
        ),
      ),
    );

    Widget hero() => DecoratedBox(
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(20),
        gradient: const LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [Color(0xff103c75), Color(0xff11645c)],
        ),
      ),
      child: Padding(
        padding: const EdgeInsets.fromLTRB(12, 16, 12, 18),
        child: Column(
          children: [
            Row(
              children: [
                Container(
                  width: 44,
                  height: 44,
                  padding: const EdgeInsets.all(5),
                  decoration: BoxDecoration(
                    color: Colors.white,
                    borderRadius: BorderRadius.circular(12),
                  ),
                  child: ExcludeSemantics(child: logo),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Text(
                    brand,
                    style: const TextStyle(
                      color: Colors.white,
                      fontWeight: FontWeight.w700,
                      fontSize: 20,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 16),
            LayoutBuilder(
              builder: (_, box) {
                final count = box.maxWidth >= (sw ? 360 : 304) * scale
                    ? 4
                    : box.maxWidth >= 150 * scale
                    ? 2
                    : 1;
                return Column(
                  children: [
                    for (int row = 0; row < 4; row += count)
                      Padding(
                        padding: EdgeInsets.only(top: row == 0 ? 0 : 10),
                        child: Row(
                          children: [
                            for (int i = row; i < row + count; i++) ...[
                              if (i != row)
                                const SizedBox(
                                  width: 1,
                                  height: 32,
                                  child: ColoredBox(color: Colors.white30),
                                ),
                              metric(i),
                            ],
                          ],
                        ),
                      ),
                  ],
                );
              },
            ),
            if (full > 0)
              Padding(
                padding: const EdgeInsets.only(top: 10),
                child: Text(
                  t(
                    'Fully occupied properties · $full',
                    'Nyumba zilizojaa · $full',
                  ),
                  style: const TextStyle(color: Colors.white, fontSize: 13),
                ),
              ),
          ],
        ),
      ),
    );

    Widget cell(
      String key,
      IconData icon,
      String label,
      VoidCallback tap,
      Color accent, {
      bool primary = false,
      bool alert = false,
      bool tool = false,
      String? value,
    }) {
      final ink = primary
          ? Colors.white
          : alert
          ? (dark ? const Color(0xffffdba4) : const Color(0xff784000))
          : colors.onSurface;
      final fill = primary
          ? const Color(0xff1055ba)
          : alert
          ? (dark ? const Color(0xff432e0f) : const Color(0xffffefd3))
          : colors.surface;
      return Material(
        color: fill,
        clipBehavior: Clip.antiAlias,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(tool ? 0 : 14),
          side: tool || primary || alert
              ? BorderSide.none
              : BorderSide(color: line),
        ),
        child: InkWell(
          key: ValueKey('landlord-$key'),
          onTap: tap,
          child: ConstrainedBox(
            constraints: BoxConstraints(
              minHeight: tool
                  ? 54
                  : alert
                  ? 52
                  : 62,
            ),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 11),
              child: Row(
                children: [
                  Icon(icon, color: primary || alert ? ink : accent, size: 23),
                  const SizedBox(width: 9),
                  Expanded(
                    child: Wrap(
                      alignment: WrapAlignment.spaceBetween,
                      crossAxisAlignment: WrapCrossAlignment.center,
                      spacing: 8,
                      runSpacing: 3,
                      children: [
                        Text(
                          label,
                          style: TextStyle(
                            color: ink,
                            fontSize: 14,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        if (value != null)
                          Text(
                            value,
                            style: TextStyle(
                              color: alert ? ink : blue,
                              fontSize: 14,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                      ],
                    ),
                  ),
                  if (tool || alert)
                    Icon(
                      Icons.chevron_right_rounded,
                      color: alert ? ink : colors.onSurfaceVariant,
                      size: 20,
                    ),
                ],
              ),
            ),
          ),
        ),
      );
    }

    final waiting = [
      if (pending > 0)
        t(
          pending == 1 ? '1 pending viewing' : '$pending pending viewings',
          'Kutazama nyumba · $pending',
        ),
      if (repairs > 0) t('Maintenance · $repairs', 'Matengenezo · $repairs'),
    ];
    final quick = [
      cell(
        'add',
        Icons.add,
        t('Add Listing', 'Ongeza nyumba'),
        add,
        blue,
        primary: true,
      ),
      cell(
        'tenants',
        Icons.people_outline,
        t('My Tenants', 'Wapangaji wangu'),
        tenants,
        blue,
      ),
      cell(
        'listings',
        Icons.home_outlined,
        t('My Listings', 'Nyumba zangu'),
        inventory,
        dark ? Colors.tealAccent : Colors.teal.shade800,
      ),
      cell(
        'payments',
        Icons.payments_outlined,
        t('Payments', 'Malipo'),
        payments,
        dark ? Colors.purpleAccent.shade100 : Colors.deepPurple,
      ),
    ];
    final tools = [
      cell(
        'escrow',
        Icons.account_balance_wallet_outlined,
        t('Escrow balance', 'Salio la escrow'),
        payments,
        blue,
        tool: true,
        value: balance,
      ),
      cell(
        'disputes',
        Icons.gavel_outlined,
        t('Disputes', 'Migogoro'),
        disputes,
        blue,
        tool: true,
      ),
      cell(
        'plans',
        Icons.auto_graph_outlined,
        t('Future Vacancy Planning', 'Mipango ya nyumba zitakazokuwa wazi'),
        planning,
        blue,
        tool: true,
        value: '$plans',
      ),
      cell(
        'account',
        Icons.verified_user_outlined,
        t('Account & Verification', 'Akaunti na uhakiki'),
        account,
        blue,
        tool: true,
      ),
    ];
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        hero(),
        const SizedBox(height: 14),
        cell(
          'requests',
          waiting.isEmpty ? Icons.inbox_outlined : Icons.schedule,
          waiting.isEmpty ? t('Requests', 'Maombi') : waiting.join(' · '),
          requests,
          blue,
          alert: waiting.isNotEmpty,
          tool: waiting.isEmpty,
          value: waiting.isEmpty
              ? t('View all', 'Ona yote')
              : t('Review', 'Kagua'),
        ),
        heading(t('Quick actions', 'Vitendo vya haraka')),
        LayoutBuilder(
          builder: (_, box) {
            final pair = box.maxWidth >= 300 * scale;
            return Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                for (int i = 0; i < 4; i += pair ? 2 : 1) ...[
                  if (i > 0) const SizedBox(height: 10),
                  if (pair)
                    IntrinsicHeight(
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Expanded(child: quick[i]),
                          const SizedBox(width: 10),
                          Expanded(child: quick[i + 1]),
                        ],
                      ),
                    )
                  else
                    quick[i],
                ],
              ],
            );
          },
        ),
        heading(t('More tools', 'Zana nyingine')),
        Material(
          color: colors.surface,
          clipBehavior: Clip.antiAlias,
          shape: RoundedRectangleBorder(
            side: BorderSide(color: line),
            borderRadius: BorderRadius.circular(16),
          ),
          child: Column(
            children: [
              for (int i = 0; i < tools.length; i++) ...[
                if (i != 0)
                  Divider(height: 1, indent: 44, endIndent: 12, color: line),
                tools[i],
              ],
            ],
          ),
        ),
      ],
    );
  }
}
