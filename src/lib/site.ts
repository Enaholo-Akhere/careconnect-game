/** Public address of the game site: canonical URLs, sitemap and the share card. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:5174").replace(/\/$/, "");

/** The main CareConnect web app. */
export const MAIN_SITE_URL = (process.env.NEXT_PUBLIC_MAIN_SITE_URL || "https://care-connect-ena.netlify.app").replace(/\/$/, "");

export const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";

export const GAME_NAME = "Healthy Plate Catcher";
export const BRAND = "CareConnect";

export const GAME_DESCRIPTION =
  "Catch healthy food, dodge the junk and build combos in a free 45-second health game by CareConnect. Earn a title like Nutrition Ninja and challenge friends on WhatsApp.";

/** The site address without the protocol, as printed on the share card. */
export const SITE_HOST = SITE_URL.replace(/^https?:\/\//, "");
