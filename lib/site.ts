/** The public address, without a slash at the end. Link previews and the sitemap need it. */
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") || "https://www.paymom3nts.xyz";
