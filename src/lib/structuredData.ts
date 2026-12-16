import { BRAND, GAME_DESCRIPTION, GAME_NAME, MAIN_SITE_URL, SITE_URL } from "./site";
import { ROUND_SECONDS, TIERS } from "./game/rules";

export const FAQ: { q: string; a: string }[] = [
  {
    q: "How do I play Healthy Plate Catcher?",
    a: `Move the plate left and right to catch healthy food like broccoli, fish, fruit and water, and dodge junk food like doughnuts, chips and soda. A round lasts ${ROUND_SECONDS} seconds.`,
  },
  {
    q: "How does scoring work?",
    a: "Each healthy catch is worth 10 points. Catch healthy food in a row to build a combo: every 5 in a row raises your multiplier, up to ×5. Catching junk costs 15 points and breaks your combo, and letting healthy food fall also breaks it.",
  },
  {
    q: "Is the game free?",
    a: "Yes. You can play as many rounds as you like without an account. A free CareConnect account lets you save your scores, appear on the leaderboard and get a share card.",
  },
  {
    q: "How do I share my score to my WhatsApp Status?",
    a: "After a round, save your score and tap “Share to WhatsApp Status”. On your phone, pick WhatsApp from the share menu, then My Status. On a computer the image downloads so you can post it from your phone.",
  },
  {
    q: "What titles can I earn?",
    a: TIERS.slice()
      .reverse()
      .map((t) => `${t.title} (${t.min}+ points)`)
      .join(", ")
      .concat("."),
  },
  {
    q: "Does it work on my phone?",
    a: "Yes. It runs in any modern mobile or desktop browser, with nothing to install. Drag your finger to move the plate, or use the mouse or arrow keys on a computer.",
  },
];

export const jsonLd = () => [
  {
    "@context": "https://schema.org",
    "@type": "VideoGame",
    name: GAME_NAME,
    url: SITE_URL,
    description: GAME_DESCRIPTION,
    genre: ["Casual", "Arcade", "Educational"],
    gamePlatform: ["Web browser", "Mobile web"],
    applicationCategory: "Game",
    operatingSystem: "Any",
    playMode: "SinglePlayer",
    inLanguage: "en",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "NGN" },
    image: `${SITE_URL}/opengraph-image`,
    publisher: { "@type": "Organization", name: BRAND, url: MAIN_SITE_URL },
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  },
];
