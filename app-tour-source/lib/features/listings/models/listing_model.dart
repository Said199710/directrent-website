// Presentation-only adapter for synthetic preview data. Not a live app model.
class Listing {
  const Listing({required this.title, required this.approximateLocation, required this.price, required this.bedrooms, required this.bathrooms, this.availableUnits = 1, this.verificationStatus = 'verified', this.imageUrl});
  final String title, approximateLocation, verificationStatus;
  final double price;
  final int bedrooms, bathrooms, availableUnits;
  final String? imageUrl;
}
