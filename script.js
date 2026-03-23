// =============================================================================
// SHOPIFY CUSTOM PIXEL — GOOGLE ADS CONVERSION TRACKING (DIRECT PIXEL)
// =============================================================================
// Version: 2.0.0
// Environment: Shopify → Customer Events → Custom Pixel
// Target: Google Ads via direct conversion pixel requests
//
// This script bypasses gtag.js entirely and sends conversion hits directly
// to Google's conversion endpoint using image pixel requests. This approach
// works reliably inside Shopify's sandboxed Custom Pixel environment.
//
// SETUP:
// 1. Replace the CONVERSION_ID and CONVERSION_LABELS with your values
// 2. Paste this script into a Custom Pixel in Shopify
// 3. Connect the pixel
// =============================================================================

// -----------------------------------------------------------------------------
// CONFIGURATION
// -----------------------------------------------------------------------------

const CONVERSION_ID = 'your_conversion_id_here'; // Numeric part only (without "AW-")

const CONVERSION_LABELS = {
  page_view: 'your_page_view_label_here',
  add_to_cart: 'your_add_to_cart_label_here',
  begin_checkout: 'your_begin_checkout_label_here',
  purchase: 'your_purchase_label_here'
};

// -----------------------------------------------------------------------------
// CORE: Send Google Ads Conversion via Direct Pixel Request
// -----------------------------------------------------------------------------
// Fires a 1x1 image pixel to Google's conversion endpoint. This is the same
// mechanism Google uses as a <noscript> fallback in their own conversion tags.
// It works without gtag.js, without DOM manipulation beyond creating an Image,
// and reliably fires inside Shopify's sandbox.
//
// Parameters:
//   label       - The conversion label string
//   value       - Numeric conversion value
//   currency    - Three-letter currency code (e.g. 'USD')
//   orderId     - Transaction ID for deduplication (optional)
// -----------------------------------------------------------------------------

function sendConversion(label, value, currency, orderId) {
  try {
    const url = 'https://www.googleadservices.com/pagead/conversion/' +
      CONVERSION_ID + '/' +
      '?label=' + encodeURIComponent(label) +
      '&value=' + encodeURIComponent(value || 0) +
      '&currency_code=' + encodeURIComponent(currency || 'USD') +
      '&conversion_format=2' +
      '&script=0' +
      '&guid=ON' +
      (orderId ? '&oid=' + encodeURIComponent(orderId) : '') +
      '&random=' + Math.floor(Math.random() * 1000000);

    // Method 1: Image pixel (most reliable in sandboxed environments)
    const img = new Image(1, 1);
    img.src = url;

    // Method 2: Also send via fetch as backup
    fetch(url, { method: 'GET', mode: 'no-cors', keepalive: true }).catch(function() {});
  } catch (e) {
    // Silently fail — never block the storefront
  }
}

// -----------------------------------------------------------------------------
// UTILITY: Extract Product Variant → Item
// -----------------------------------------------------------------------------

function variantToItem(variant, quantity) {
  if (!variant) return null;
  const product = variant.product || {};
  return {
    item_id: product.id ? String(product.id) : (variant.sku || ''),
    item_name: product.title || '',
    price: variant.price?.amount ?? 0,
    quantity: quantity ?? 1
  };
}

// -----------------------------------------------------------------------------
// UTILITY: Build Items Array from Checkout Line Items
// -----------------------------------------------------------------------------

function checkoutLineItemsToItems(lineItems) {
  if (!Array.isArray(lineItems)) return [];
  return lineItems.map(function(li) { return variantToItem(li?.variant, li?.quantity); }).filter(Boolean);
}

// =============================================================================
// EVENT SUBSCRIPTIONS
// =============================================================================

// -----------------------------------------------------------------------------
// 1. PAGE VIEW
// -----------------------------------------------------------------------------

analytics.subscribe('page_viewed', function(event) {
  try {
    sendConversion(CONVERSION_LABELS.page_view, 0, 'USD');
  } catch (e) { /* defensive */ }
});

// -----------------------------------------------------------------------------
// 2. ADD TO CART
// -----------------------------------------------------------------------------

analytics.subscribe('product_added_to_cart', function(event) {
  try {
    var cartLine = event.data?.cartLine;
    if (!cartLine) return;

    var cost = cartLine.cost?.totalAmount;
    var value = cost?.amount ?? 0;
    var currency = cost?.currencyCode || 'USD';

    sendConversion(CONVERSION_LABELS.add_to_cart, value, currency);
  } catch (e) { /* defensive */ }
});

// -----------------------------------------------------------------------------
// 3. BEGIN CHECKOUT
// -----------------------------------------------------------------------------

analytics.subscribe('checkout_started', function(event) {
  try {
    var checkout = event.data?.checkout;
    if (!checkout) return;

    var value = checkout.totalPrice?.amount ?? 0;
    var currency = checkout.currencyCode || 'USD';

    sendConversion(CONVERSION_LABELS.begin_checkout, value, currency);
  } catch (e) { /* defensive */ }
});

// -----------------------------------------------------------------------------
// 4. PURCHASE
// -----------------------------------------------------------------------------

analytics.subscribe('checkout_completed', function(event) {
  try {
    var checkout = event.data?.checkout;
    if (!checkout) return;

    var value = checkout.totalPrice?.amount ?? 0;
    var currency = checkout.currencyCode || 'USD';
    var transactionId = checkout.order?.id || checkout.token || event.id || '';

    sendConversion(CONVERSION_LABELS.purchase, value, currency, String(transactionId));
  } catch (e) { /* defensive */ }
});