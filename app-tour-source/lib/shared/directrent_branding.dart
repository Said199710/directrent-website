import 'package:flutter/material.dart';

class DirectRentBranding extends StatelessWidget {
  const DirectRentBranding({
    super.key,
    this.logoWidth,
    this.showName = false,
    this.showTagline = false,
    this.spacing = 12,
    this.center = true,
  });

  final double? logoWidth;
  final bool showName;
  final bool showTagline;
  final double spacing;
  final bool center;

  static const String logoAsset = 'assets/branding/directrent-logo.png';
  static const String appIconAsset = 'assets/branding/directrent-app-icon.png';

  @override
  Widget build(BuildContext context) {
    final width =
        logoWidth ?? (MediaQuery.of(context).size.width >= 600 ? 220.0 : 150.0);

    final children = <Widget>[
      Image.asset(
        logoAsset,
        width: width,
        fit: BoxFit.contain,
        semanticLabel: 'DirectRent logo',
      ),
      if (showName) ...[
        SizedBox(height: spacing),
        Text(
          'DirectRent',
          textAlign: TextAlign.center,
          style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                fontWeight: FontWeight.w900,
              ),
        ),
      ],
      if (showTagline) ...[
        const SizedBox(height: 6),
        Text(
          'Verified Connections. Transparent Renting.',
          textAlign: TextAlign.center,
          style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                color: Theme.of(context).colorScheme.onSurfaceVariant,
                fontWeight: FontWeight.w500,
              ),
        ),
      ],
    ];

    final column = Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment:
          center ? CrossAxisAlignment.center : CrossAxisAlignment.start,
      children: children,
    );

    return center ? Center(child: column) : column;
  }
}
