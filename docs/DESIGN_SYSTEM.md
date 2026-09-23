# Norwich One Design System

## Visual direction

Norwich One combines the clarity of a modern UK fintech product with the practical visual language of a local technology marketplace. The interface stays restrained: imagery identifies devices, categories, parts, and merchants rather than acting as decoration.

## Colour

- **Ink `#071b2f`:** primary navigation, hero surfaces, high-emphasis controls
- **Navy `#0b2847`:** secondary brand surfaces and technical accents
- **Green `#27d07d`:** primary actions, selection, focus, and positive status
- **Mint `#dff9ec`:** quiet selected states and supporting highlights
- **Cloud `#f5f7f8`:** page and grouped-content backgrounds
- **White `#ffffff`:** cards and content surfaces

Green must not become the default colour for large text blocks. Body copy uses ink or accessible slate tones.

## Typography

The current system font stack is retained for fast loading and reliable rendering. Headings use heavy weight and tight tracking; body copy uses regular weight with generous line height. Main body text should remain at least 16px, interface labels normally at least 14px, and secondary metadata never below 12px.

## Spacing and shape

- Page gutters: 20px mobile, 32px tablet, 40px desktop
- Section rhythm: generally 64–80px vertically
- Cards: 16px radius, 1px cool-grey border, restrained lift shadow
- Primary controls: 12px radius and a minimum 48px touch height
- Media: stable `16:9` or `4:3` aspect ratios to prevent layout shift

## Card system

Service cards pair one meaningful image crop with a concise title, description, and single route. Product cards prioritise the product visual, then condition/category, model, specification, warranty/availability, merchant identity, and price. Dashboard statistic cards remain numeric; only activity rows receive small identifying thumbnails.

## Imagery

Project-owned demo imagery lives in `/public/demo/`. It is compressed to practical responsive dimensions and rendered with `next/image`. Images must be brand-neutral, free of logos and embedded text, and clearly treated as illustrative rather than live stock.

- Device imagery uses clean studio compositions and neutral device finishes.
- Accessories use separated flat-lay compositions with recognisable product forms.
- Spare parts use a darker, precise technical surface to distinguish trade inventory.
- Decorative images use empty alt text; informative catalogue and selector images use concise product-oriented alt text.

Generated demo assets can be replaced without changing layouts by retaining their filenames and aspect ratios or updating the central mappings in `components/visuals.tsx`.

## Merchant imagery

`MerchantAvatar` provides a consistent fallback from merchant initials. Production merchant logos should be verified, square, high contrast, and stored through managed uploads later. Every fictional merchant must be labelled as demo data. `data/demo.ts` contains the development-only iTech Norwich placeholder and intentionally includes no unverified business details.

## Brand assets

Approved assets belong in `/public/brand/`. `mark-fallback.svg` is the temporary N1 mark and is consumed only through `BrandLogo`, making the final Norwich One identity replaceable in headers, dashboards, authentication screens, email templates, and future PWA assets. The final production logo must be supplied by the product owner; no cathedral-inspired logo has been invented in this sprint.

## Responsive principles

- 375px: one-column product cards, two-column tap-friendly selectors, compact media heights
- 768px: two-column catalogues and expanded form layouts
- 1440px: three-column catalogues within the existing 1200px maximum content width
- Horizontal scrolling is reserved for deliberate category rails and must expose complete, tappable tiles.
- Information remains in semantic text; no action or status is communicated by imagery or colour alone.

