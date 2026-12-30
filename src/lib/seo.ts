import {
  buildCanonicalUrl,
  buildOpenGraph,
  buildRobotsDirectives,
  buildTwitterMetadata,
  composeSchemas,
  createOrganizationSchema,
  createProductSchema,
  createSEOConfig,
  createWebsiteSchema,
  safeJsonLdSerialize,
} from 'react-ssr-seo-toolkit';
import { printValidationReport, validateSEO } from 'react-ssr-seo-toolkit/validation';

export const SITE_URL = 'https://glowinggel.tech';
export const SITE_NAME = 'GlowGel';
export const PRODUCT_IMAGE_URL = `${SITE_URL}/images/product.jpg`;
export const HOME_TITLE = 'Glowing Gel 70 ml | GlowGel Bangladesh';
export const HOME_DESCRIPTION =
  'GlowGel Glowing Gel 70 ml with a pH-balanced, gentle formula. ৳890 with free delivery and Cash on Delivery in Bangladesh.';
export const HOME_CANONICAL_URL = buildCanonicalUrl(SITE_URL, '/');

const structuredData = composeSchemas(
  createOrganizationSchema({
    name: SITE_NAME,
    url: SITE_URL,
    logo: `${SITE_URL}/images/logo.png`,
    description: HOME_DESCRIPTION,
  }),
  createWebsiteSchema({
    name: SITE_NAME,
    url: SITE_URL,
    description: HOME_DESCRIPTION,
  }),
  createProductSchema({
    name: 'Glowing Gel',
    url: HOME_CANONICAL_URL,
    description: 'Glowing Gel, 70 ml. pH-balanced with a gentle formula.',
    images: [PRODUCT_IMAGE_URL],
    brand: SITE_NAME,
    price: 890,
    priceCurrency: 'BDT',
  })
);

export const HOME_SEO = createSEOConfig({
  title: HOME_TITLE,
  description: HOME_DESCRIPTION,
  canonical: HOME_CANONICAL_URL,
  robots: {
    index: true,
    follow: true,
    maxImagePreview: 'large',
  },
  openGraph: {
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    url: HOME_CANONICAL_URL,
    siteName: SITE_NAME,
    type: 'product',
    locale: 'bn_BD',
    images: [{
      url: PRODUCT_IMAGE_URL,
      width: 804,
      height: 960,
      alt: 'GlowGel Glowing Gel 70 ml',
      type: 'image/jpeg',
    }],
  },
  twitter: {
    card: 'summary_large_image',
    title: HOME_TITLE,
    description: HOME_DESCRIPTION,
    image: PRODUCT_IMAGE_URL,
    imageAlt: 'GlowGel Glowing Gel 70 ml',
  },
  jsonLd: structuredData,
});

export const HOME_OPEN_GRAPH = buildOpenGraph(HOME_SEO.openGraph);
export const HOME_TWITTER_META = buildTwitterMetadata(HOME_SEO.twitter);
export const HOME_ROBOTS = buildRobotsDirectives(HOME_SEO.robots);
export const HOME_JSON_LD = safeJsonLdSerialize(HOME_SEO.jsonLd);

const validationIssues = validateSEO([
  {
    path: '/',
    name: 'GlowGel Home',
    seo: HOME_SEO,
  },
]);

if (validationIssues.length > 0) {
  console.warn(printValidationReport(validationIssues));
}
