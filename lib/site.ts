/** The public address, such as https://ybrand.app, without a slash at the end. Link previews and the sitemap need it. */
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") || null;
