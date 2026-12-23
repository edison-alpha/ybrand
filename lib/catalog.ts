import LOGOS from "./catalog-logos.json" with { type: "json" };

/**
 * Companies people meet in daily life, in the order the home screen shows them. `id` is the CoinGecko RWA id. `makes`
 * is what search and the list use: names of things people actually buy. Any other listed stock still works through
 * search and the camera; it just has no hand-written text.
 */
export type Company = {
  id: string;
  /** Background of the company's own logo, a touch darker where white text needs it. */
  color: string;
  name: string;
  makes: string;
  about: string;
};

export const CATALOG: Company[] = [
  {
    id: "apple",
    color: "#666666",
    name: "Apple",
    makes: "iPhone, Mac, AirPods",
    about:
      "Apple makes the iPhone, Mac, iPad, Apple Watch and AirPods. It also earns money every month from the App Store, iCloud and Apple Music.",
  },
  {
    id: "nike",
    color: "#111111",
    name: "Nike",
    makes: "Air Force 1, Jordan, Converse",
    about:
      "Nike designs sports shoes and clothes, and also owns Jordan and Converse. Other factories make the products; Nike sells them in its own shops, online and through other stores.",
  },
  {
    id: "mcdonald-s",
    color: "#d52a3e",
    name: "McDonald's",
    makes: "Big Mac, McNuggets, fries",
    about:
      "McDonald's is the burger chain found almost everywhere. Most restaurants are run by local owners who pay McDonald's rent and a share of their sales.",
  },
  {
    id: "coca-cola",
    color: "#e61b23",
    name: "Coca-Cola",
    makes: "Coke, Sprite, Fanta, Dasani",
    about:
      "Coca-Cola owns Coke, Sprite, Fanta, Dasani and many other drinks. It mostly makes the syrup and the brand, while partner companies bottle and deliver the drinks.",
  },
  {
    id: "netflix",
    color: "#e50914",
    name: "Netflix",
    makes: "Films and series",
    about:
      "Netflix streams films and series to people who pay a monthly fee. It spends much of that money making its own shows.",
  },
  {
    id: "starbucks",
    color: "#006241",
    name: "Starbucks",
    makes: "Coffee, Frappuccino",
    about:
      "Starbucks runs coffee shops around the world. It sells drinks and snacks in its cafés, and packaged coffee in supermarkets.",
  },
  {
    id: "tesla",
    color: "#e80026",
    name: "Tesla",
    makes: "Model 3, Model Y, Powerwall",
    about:
      "Tesla builds electric cars such as the Model 3 and Model Y. It also sells home batteries and runs its own charging network.",
  },
  {
    id: "alphabet-class-a",
    color: "#ffffff",
    name: "Alphabet (Google)",
    makes: "Google, YouTube, Android, Pixel",
    about:
      "Alphabet is the parent company of Google. It runs Search, YouTube, Android and Gmail, and most of its money comes from the ads you see there.",
  },
  {
    id: "amazon",
    color: "#fd9700",
    name: "Amazon",
    makes: "Amazon shop, Prime, Kindle, Alexa",
    about:
      "Amazon runs the online shop, Prime delivery and Prime Video, and sells Kindle and Alexa devices. It also rents computers to other companies through AWS, which earns a large part of its profit.",
  },
  {
    id: "disney",
    color: "#000000",
    name: "Disney",
    makes: "Disney+, Marvel, Pixar, parks",
    about:
      "Disney makes films and series, including Marvel, Pixar and Star Wars. It also runs theme parks, cruises and the Disney+ streaming service.",
  },
  {
    id: "meta-platforms",
    color: "#0072de",
    name: "Meta",
    makes: "Instagram, WhatsApp, Facebook",
    about:
      "Meta owns Instagram, WhatsApp and Facebook. The apps are free, and Meta earns money by showing ads in them.",
  },
  {
    id: "microsoft",
    color: "#000000",
    name: "Microsoft",
    makes: "Windows, Xbox, Office, LinkedIn",
    about:
      "Microsoft makes Windows, Office and Xbox, and owns LinkedIn. It also rents computers and software to other companies through its cloud service, Azure.",
  },
  {
    id: "spotify",
    color: "#00d84d",
    name: "Spotify",
    makes: "Music and podcasts",
    about:
      "Spotify streams music and podcasts. Some people pay a monthly fee, and others listen for free with ads. It pays part of that money to artists and labels.",
  },
  {
    id: "pepsico",
    color: "#007bb0",
    name: "PepsiCo",
    makes: "Pepsi, Lay's, Doritos, Gatorade",
    about:
      "PepsiCo makes drinks such as Pepsi and Gatorade, and snacks such as Lay's, Doritos and Cheetos. Snacks are as important to it as drinks.",
  },
  {
    id: "nvidia",
    color: "#85bb19",
    name: "Nvidia",
    makes: "GeForce graphics cards, AI chips",
    about:
      "Nvidia designs the graphics chips found in gaming PCs. The same kind of chip now runs most AI services, and that is where most of its sales come from.",
  },
  {
    id: "costco",
    color: "#e02935",
    name: "Costco",
    makes: "Costco shops, Kirkland",
    about:
      "Costco runs big warehouse shops that sell food and household goods in bulk. Shoppers pay a yearly fee to get in, and those fees are a big part of its profit.",
  },
  {
    id: "walmart",
    color: "#0053e2",
    name: "Walmart",
    makes: "Walmart, Sam's Club",
    about:
      "Walmart runs very large, low-price shops that sell food, clothes and nearly everything else. It also owns Sam's Club and a growing online shop.",
  },
  {
    id: "procter-gamble",
    color: "#186dbf",
    name: "Procter & Gamble",
    makes: "Pampers, Gillette, Oral-B, Tide",
    about:
      "Procter & Gamble makes things for the bathroom and laundry, including Pampers, Gillette, Oral-B, Tide and Head & Shoulders. People keep buying them again.",
  },
  {
    id: "airbnb",
    color: "#ff5a5f",
    name: "Airbnb",
    makes: "Homes and stays",
    about:
      "Airbnb lets people rent out a room or a home to travellers. It does not own the homes; it takes a fee from each booking.",
  },
  {
    id: "uber",
    color: "#000000",
    name: "Uber",
    makes: "Rides, Uber Eats",
    about:
      "Uber connects people who need a ride or a meal with drivers and couriers. It keeps a share of each trip and delivery.",
  },
  {
    id: "roblox",
    color: "#14171a",
    name: "Roblox",
    makes: "Roblox, Robux",
    about:
      "Roblox is a place where people play games made by other players. It earns money when players buy Robux, its in-game currency.",
  },
  {
    id: "amd",
    color: "#333333",
    name: "AMD",
    makes: "Ryzen, Radeon",
    about:
      "AMD designs the Ryzen and Radeon chips used in PCs. Its chips are also inside the PlayStation and Xbox, and in large data centres.",
  },
  {
    id: "intel",
    color: "#089efd",
    name: "Intel",
    makes: "Core processors",
    about:
      "Intel makes the processors inside many laptops and desktop PCs. Unlike most rivals, it runs its own chip factories.",
  },
  {
    id: "visa",
    color: "#2639c3",
    name: "Visa",
    makes: "Visa cards",
    about:
      "Visa runs the network that moves money when you tap a Visa card. Banks issue the cards and lend the money; Visa takes a small fee on each payment.",
  },
  {
    id: "gamestop",
    color: "#14161a",
    name: "GameStop",
    makes: "Games, consoles, trading cards",
    about:
      "GameStop sells video games, consoles and collectibles in shops and online. It buys used games from customers and sells them again.",
  },
];

export const inCatalog = (id: string): Company | undefined => CATALOG.find((c) => c.id === id);

/** Logo addresses saved on 24 Dec 2026, for when CoinGecko refuses to answer. The pictures load from its open image host. */
export const savedLogo = (id: string): string | null => (LOGOS as Record<string, string>)[id] ?? null;
