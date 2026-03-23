# Shopify Google Ads Conversion Tracking

A lightweight Shopify Custom Pixel script that sends Google Ads conversion events directly — no Google Tag Manager or gtag.js required.

## How It Works

The script subscribes to Shopify customer events and fires conversion hits to Google's conversion endpoint (`googleadservices.com`) using two methods:

1. **Image Pixel** (primary) — creates a 1×1 invisible image pointing to the conversion URL
2. **Fetch** (fallback) — makes a GET request if the image method fails

This mirrors Google's own `<noscript>` conversion tag approach and works reliably inside Shopify's sandboxed Custom Pixel environment.

## Tracked Events

| Shopify Event | Google Ads Goal | Data Sent |
|---|---|---|
| `page_viewed` | Page View | None (fires with value 0) |
| `product_added_to_cart` | Add to Cart | Product cost, currency |
| `checkout_started` | Begin Checkout | Cart total, currency |
| `checkout_completed` | Purchase | Order total, currency, order ID |

## Setup

### 1. Get Your Google Ads Conversion Details

For each conversion action you want to track, you need:

- **Conversion ID** — the numeric part of your tag ID (e.g., `123456789` from `AW-123456789`)
- **Conversion Label** — the label string for each action (e.g., `AbCdEfGhIjKlMnOp`)

Find these in Google Ads under **Tools & Settings > Measurement > Conversions**, then select the conversion action and view the tag details.

### 2. Configure the Script

Open [script.js](script.js) and update the values at the top:

```javascript
const CONVERSION_ID = 'your_conversion_id_here'; // Numeric only, without "AW-"

const CONVERSION_LABELS = {
  page_view:       'your_page_view_label_here',
  add_to_cart:     'your_add_to_cart_label_here',
  begin_checkout:  'your_begin_checkout_label_here',
  purchase:        'your_purchase_label_here',
};
```

> **Note:** Only include conversion labels for actions you've set up in Google Ads. If you don't track add-to-cart, you can leave that label blank or remove the event handler.

### 3. Add the Pixel to Shopify

1. In your Shopify Admin, go to **Settings > Customer events**
2. Click **Add custom pixel**
3. Give it a name (e.g., `Google Ads Conversions`)
4. Paste the entire contents of [script.js](script.js) into the code editor
5. Click **Save**, then **Connect**

The pixel is now active and will fire on the configured events.

## Conversion URL Parameters

The script sends the following parameters with each conversion hit:

| Parameter | Description |
|---|---|
| `conversion_id` | Your Google Ads Conversion ID |
| `label` | Conversion-specific label |
| `value` | Monetary value of the conversion |
| `currency_code` | 3-letter ISO currency code (defaults to `USD`) |
| `oid` | Order ID for deduplication (purchase events only) |
| `conversion_format` | Set to `2` (standard pixel format) |
| `random` | Cache-busting random number |

## Error Handling

All event handlers are wrapped in `try/catch` blocks. Network failures silently resolve. The script is designed to **never interrupt the customer's experience**, regardless of network conditions or unexpected data shapes.

## Requirements

- A Shopify store with access to **Customer Events** (available on all plans)
- A Google Ads account with conversion actions configured
- No external dependencies — pure JavaScript, no npm, no build step

## Limitations

- **No consent mode support** — the script fires on every qualifying event regardless of cookie consent. If you need consent-aware tracking, consider using Google Tag Manager with Consent Mode v2 instead.
- **No enhanced conversions** — hashed customer data (email, phone) is not sent. This is a basic conversion pixel only.
- **Shopify sandbox restrictions** — the script runs in a sandboxed iframe. Direct DOM access to the storefront is not available by design.
