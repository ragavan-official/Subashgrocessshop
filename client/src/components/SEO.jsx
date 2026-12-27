import { Helmet } from 'react-helmet-async';

const SITE_URL = 'https://ssgroceryshop.com';
const SITE_NAME = 'Subash Groceries Shop';
const DEFAULT_IMAGE = `${SITE_URL}/og-image.jpg`;
const DEFAULT_TITLE =
  'Subash Groceries Shop | Fresh Groceries Delivered Fast in Melapalayam, Tirunelveli';
const DEFAULT_DESCRIPTION =
  'Subash Groceries Shop (ssgroceryshop.com) is a grocery shop in Melapalayam, Tirunelveli for dal, rice, atta, masala, spices, dairy, bakery, dry fruits, snacks, beverages and household essentials with home delivery.';

export default function SEO({
  title = DEFAULT_TITLE,
  description = DEFAULT_DESCRIPTION,
  ogDescription = '',
  path = '/',
  image = DEFAULT_IMAGE,
  noindex = false,
  jsonLd = null,
}) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const canonicalUrl = `${SITE_URL}${normalizedPath}`;
  const socialDesc = ogDescription || description;
  const ogImage =
    image.startsWith('http://') || image.startsWith('https://')
      ? image
      : `${SITE_URL}${image.startsWith('/') ? image : `/${image}`}`;

  const ldItems = Array.isArray(jsonLd) ? jsonLd.filter(Boolean) : jsonLd ? [jsonLd] : [];

  return (
    <Helmet prioritizeSeoTags>
      <title>{title}</title>
      <meta name="description" content={description} />
      <meta name="robots" content={noindex ? 'noindex, nofollow' : 'index, follow'} />
      <link rel="canonical" href={canonicalUrl} />

      {/* Open Graph */}
      <meta property="og:type" content="website" />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={socialDesc} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:image" content={ogImage} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />

      {/* Twitter Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={socialDesc} />
      <meta name="twitter:image" content={ogImage} />

      {/* Structured Data (JSON-LD) */}
      {ldItems.map((schema, idx) => (
        <script key={idx} type="application/ld+json">
          {JSON.stringify(schema)}
        </script>
      ))}
    </Helmet>
  );
}
