import "dotenv/config";
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient();

const restaurantId = "rest_olivera_demo";

const categories = [
  {
    id: "cat_starters",
    name: "Starters",
    slug: "starters",
    sortOrder: 1,
    description: "Light beginnings crafted with seasonal intent.",
  },
  {
    id: "cat_mains",
    name: "Main Courses",
    slug: "main-courses",
    sortOrder: 2,
    description: "Thoughtful plates at the heart of the table.",
  },
  {
    id: "cat_pasta",
    name: "Pasta & Signatures",
    slug: "pasta-signatures",
    sortOrder: 3,
    description: "Handmade pasta and house signatures.",
  },
  {
    id: "cat_desserts",
    name: "Desserts",
    slug: "desserts",
    sortOrder: 4,
    description: "A refined finish.",
  },
  {
    id: "cat_beverages",
    name: "Beverages",
    slug: "beverages",
    sortOrder: 5,
    description: "Curated drinks, crafted without alcohol.",
  },
  {
    id: "cat_specials",
    name: "Chef's Specials",
    slug: "specials",
    sortOrder: 6,
    description: "Limited seasonal expressions from the kitchen.",
  },
];

type DishSeed = {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  imageUrl: string;
  isAvailable: boolean;
  isFeatured: boolean;
  allergens: string[];
  dietaryTags: string[];
  calories?: number;
  prepTimeMinutes?: number;
};

const dishes: DishSeed[] = [
  // Starters (5)
  {
    id: "dish_01",
    categoryId: "cat_starters",
    name: "Citrus Artichoke Salad",
    slug: "citrus-artichoke-salad",
    description:
      "Marinated artichokes, shaved fennel, blood orange, and herb oil.",
    price: 14,
    imageUrl: "/images/starter.jpg",
    isAvailable: true,
    isFeatured: true,
    allergens: [],
    dietaryTags: ["vegan", "gluten-free"],
    calories: 220,
    prepTimeMinutes: 8,
  },
  {
    id: "dish_02",
    categoryId: "cat_starters",
    name: "Burrata & Heirloom Tomato",
    slug: "burrata-heirloom-tomato",
    description: "Creamy burrata, heirloom tomatoes, basil, and aged balsamic.",
    price: 16,
    imageUrl: "/images/starter.jpg",
    isAvailable: true,
    isFeatured: false,
    allergens: ["dairy"],
    dietaryTags: ["vegetarian", "gluten-free"],
    calories: 340,
    prepTimeMinutes: 7,
  },
  {
    id: "dish_03",
    categoryId: "cat_starters",
    name: "Seared Scallops",
    slug: "seared-scallops",
    description: "Day-boat scallops with cauliflower purée and crispy capers.",
    price: 19,
    imageUrl: "/images/starter.jpg",
    isAvailable: true,
    isFeatured: false,
    allergens: ["molluscs"],
    dietaryTags: ["gluten-free"],
    calories: 280,
    prepTimeMinutes: 12,
  },
  {
    id: "dish_04",
    categoryId: "cat_starters",
    name: "Roasted Beet Carpaccio",
    slug: "roasted-beet-carpaccio",
    description: "Roasted beets, walnut crumble, goat cheese, and arugula.",
    price: 13,
    imageUrl: "/images/starter.jpg",
    isAvailable: true,
    isFeatured: false,
    allergens: ["dairy", "nuts"],
    dietaryTags: ["vegetarian", "gluten-free"],
    calories: 260,
    prepTimeMinutes: 9,
  },
  {
    id: "dish_05",
    categoryId: "cat_starters",
    name: "Soup of the Day",
    slug: "soup-of-the-day",
    description:
      "A daily preparation from seasonal market vegetables, served with sourdough.",
    price: 11,
    imageUrl: "/images/starter.jpg",
    isAvailable: true,
    isFeatured: false,
    allergens: ["gluten"],
    dietaryTags: ["vegetarian"],
    calories: 190,
    prepTimeMinutes: 6,
  },
  // Mains (6)
  {
    id: "dish_06",
    categoryId: "cat_mains",
    name: "Citrus Herb Salmon",
    slug: "citrus-herb-salmon",
    description:
      "Pan-seared salmon with charred lemon, garden herbs, and seasonal greens.",
    price: 28,
    imageUrl: "/images/main.jpg",
    isAvailable: true,
    isFeatured: true,
    allergens: ["fish"],
    dietaryTags: ["gluten-free"],
    calories: 520,
    prepTimeMinutes: 18,
  },
  {
    id: "dish_07",
    categoryId: "cat_mains",
    name: "Olive & Thyme Chicken",
    slug: "olive-thyme-chicken",
    description:
      "Free-range chicken breast, marinated olives, thyme jus, and roasted potatoes.",
    price: 26,
    imageUrl: "/images/main.jpg",
    isAvailable: true,
    isFeatured: true,
    allergens: [],
    dietaryTags: ["gluten-free"],
    calories: 560,
    prepTimeMinutes: 22,
  },
  {
    id: "dish_08",
    categoryId: "cat_mains",
    name: "Grilled Sea Bass",
    slug: "grilled-sea-bass",
    description:
      "Line-caught sea bass with fennel confit, caper butter, and lemon.",
    price: 30,
    imageUrl: "/images/main.jpg",
    isAvailable: true,
    isFeatured: false,
    allergens: ["fish", "dairy"],
    dietaryTags: ["gluten-free"],
    calories: 480,
    prepTimeMinutes: 20,
  },
  {
    id: "dish_09",
    categoryId: "cat_mains",
    name: "Braised Short Rib",
    slug: "braised-short-rib",
    description:
      "Slow-braised beef short rib with parsnip purée and red wine reduction.",
    price: 34,
    imageUrl: "/images/main.jpg",
    isAvailable: true,
    isFeatured: false,
    allergens: [],
    dietaryTags: ["gluten-free"],
    calories: 690,
    prepTimeMinutes: 25,
  },
  {
    id: "dish_10",
    categoryId: "cat_mains",
    name: "Roasted Cauliflower Steak",
    slug: "roasted-cauliflower-steak",
    description:
      "Charred cauliflower, romesco, toasted almonds, and herb salad.",
    price: 22,
    imageUrl: "/images/main.jpg",
    isAvailable: true,
    isFeatured: false,
    allergens: ["nuts"],
    dietaryTags: ["vegan", "gluten-free"],
    calories: 410,
    prepTimeMinutes: 16,
  },
  {
    id: "dish_11",
    categoryId: "cat_mains",
    name: "Lamb Loin & Rosemary",
    slug: "lamb-loin-rosemary",
    description:
      "Tender lamb loin, rosemary jus, roasted roots, and mint gremolata.",
    price: 36,
    imageUrl: "/images/main.jpg",
    isAvailable: false,
    isFeatured: false,
    allergens: [],
    dietaryTags: ["gluten-free"],
    calories: 640,
    prepTimeMinutes: 24,
  },
  // Pasta & Signatures (5)
  {
    id: "dish_12",
    categoryId: "cat_pasta",
    name: "Wild Mushroom Risotto",
    slug: "wild-mushroom-risotto",
    description:
      "Arborio rice, roasted wild mushrooms, aged parmesan, and truffle oil.",
    price: 24,
    imageUrl: "/images/pasta.jpg",
    isAvailable: true,
    isFeatured: true,
    allergens: ["dairy"],
    dietaryTags: ["vegetarian", "gluten-free"],
    calories: 580,
    prepTimeMinutes: 20,
  },
  {
    id: "dish_13",
    categoryId: "cat_pasta",
    name: "Handmade Tagliatelle",
    slug: "handmade-tagliatelle",
    description: "Fresh tagliatelle with slow-cooked ragù and pecorino.",
    price: 23,
    imageUrl: "/images/pasta.jpg",
    isAvailable: true,
    isFeatured: false,
    allergens: ["gluten", "dairy", "egg"],
    dietaryTags: [],
    calories: 620,
    prepTimeMinutes: 18,
  },
  {
    id: "dish_14",
    categoryId: "cat_pasta",
    name: "Lemon Ricotta Ravioli",
    slug: "lemon-ricotta-ravioli",
    description:
      "House ravioli filled with lemon ricotta, sage butter, and pine nuts.",
    price: 22,
    imageUrl: "/images/pasta.jpg",
    isAvailable: true,
    isFeatured: false,
    allergens: ["gluten", "dairy", "egg", "nuts"],
    dietaryTags: ["vegetarian"],
    calories: 540,
    prepTimeMinutes: 16,
  },
  {
    id: "dish_15",
    categoryId: "cat_pasta",
    name: "Spaghetti Aglio e Olio",
    slug: "spaghetti-aglio-e-olio",
    description:
      "Classic garlic, olive oil, chili, parsley, and toasted breadcrumbs.",
    price: 18,
    imageUrl: "/images/pasta.jpg",
    isAvailable: true,
    isFeatured: false,
    allergens: ["gluten"],
    dietaryTags: ["vegan"],
    calories: 490,
    prepTimeMinutes: 12,
  },
  {
    id: "dish_16",
    categoryId: "cat_pasta",
    name: "Prawn Linguine",
    slug: "prawn-linguine",
    description:
      "Linguine with tiger prawns, cherry tomato, white wine, and chili.",
    price: 27,
    imageUrl: "/images/pasta.jpg",
    isAvailable: true,
    isFeatured: false,
    allergens: ["gluten", "crustaceans"],
    dietaryTags: [],
    calories: 590,
    prepTimeMinutes: 17,
  },
  // Desserts (5)
  {
    id: "dish_17",
    categoryId: "cat_desserts",
    name: "Dark Chocolate Tart",
    slug: "dark-chocolate-tart",
    description:
      "Silky dark chocolate ganache, cocoa crust, and seasonal berries.",
    price: 12,
    imageUrl: "/images/dessert.jpg",
    isAvailable: true,
    isFeatured: true,
    allergens: ["gluten", "dairy", "egg"],
    dietaryTags: ["vegetarian"],
    calories: 450,
    prepTimeMinutes: 8,
  },
  {
    id: "dish_18",
    categoryId: "cat_desserts",
    name: "Vanilla Bean Panna Cotta",
    slug: "vanilla-bean-panna-cotta",
    description: "Vanilla panna cotta with macerated strawberries and basil.",
    price: 11,
    imageUrl: "/images/dessert.jpg",
    isAvailable: true,
    isFeatured: false,
    allergens: ["dairy"],
    dietaryTags: ["vegetarian", "gluten-free"],
    calories: 360,
    prepTimeMinutes: 6,
  },
  {
    id: "dish_19",
    categoryId: "cat_desserts",
    name: "Lemon Olive Oil Cake",
    slug: "lemon-olive-oil-cake",
    description: "Moist lemon cake, whipped mascarpone, and candied citrus.",
    price: 10,
    imageUrl: "/images/dessert.jpg",
    isAvailable: true,
    isFeatured: false,
    allergens: ["gluten", "dairy", "egg"],
    dietaryTags: ["vegetarian"],
    calories: 420,
    prepTimeMinutes: 5,
  },
  {
    id: "dish_20",
    categoryId: "cat_desserts",
    name: "Seasonal Sorbet Trio",
    slug: "seasonal-sorbet-trio",
    description: "Three rotating sorbets made from seasonal fruit.",
    price: 9,
    imageUrl: "/images/dessert.jpg",
    isAvailable: true,
    isFeatured: false,
    allergens: [],
    dietaryTags: ["vegan", "gluten-free"],
    calories: 210,
    prepTimeMinutes: 4,
  },
  {
    id: "dish_21",
    categoryId: "cat_desserts",
    name: "Tiramisu",
    slug: "tiramisu",
    description:
      "Classic espresso-soaked layers with mascarpone cream and cocoa.",
    price: 12,
    imageUrl: "/images/dessert.jpg",
    isAvailable: true,
    isFeatured: false,
    allergens: ["gluten", "dairy", "egg"],
    dietaryTags: ["vegetarian"],
    calories: 480,
    prepTimeMinutes: 5,
  },
  // Beverages (5)
  {
    id: "dish_22",
    categoryId: "cat_beverages",
    name: "House Sparkling Water",
    slug: "house-sparkling-water",
    description: "Chilled sparkling water with lemon peel.",
    price: 5,
    imageUrl: "/images/beverage.jpg",
    isAvailable: true,
    isFeatured: false,
    allergens: [],
    dietaryTags: ["vegan", "gluten-free"],
    calories: 0,
    prepTimeMinutes: 2,
  },
  {
    id: "dish_23",
    categoryId: "cat_beverages",
    name: "Fresh Citrus Press",
    slug: "fresh-citrus-press",
    description: "Orange and grapefruit pressed to order.",
    price: 7,
    imageUrl: "/images/beverage.jpg",
    isAvailable: true,
    isFeatured: false,
    allergens: [],
    dietaryTags: ["vegan", "gluten-free"],
    calories: 120,
    prepTimeMinutes: 3,
  },
  {
    id: "dish_24",
    categoryId: "cat_beverages",
    name: "Herbal Garden Tea",
    slug: "herbal-garden-tea",
    description: "A calming infusion of mint, chamomile, and lemon verbena.",
    price: 6,
    imageUrl: "/images/beverage.jpg",
    isAvailable: true,
    isFeatured: false,
    allergens: [],
    dietaryTags: ["vegan", "gluten-free"],
    calories: 5,
    prepTimeMinutes: 4,
  },
  {
    id: "dish_25",
    categoryId: "cat_beverages",
    name: "Artisan Espresso",
    slug: "artisan-espresso",
    description: "Rich, balanced espresso pulled from a house blend.",
    price: 4,
    imageUrl: "/images/beverage.jpg",
    isAvailable: true,
    isFeatured: false,
    allergens: [],
    dietaryTags: ["vegan", "gluten-free"],
    calories: 5,
    prepTimeMinutes: 2,
  },
  {
    id: "dish_26",
    categoryId: "cat_beverages",
    name: "Cucumber Mint Cooler",
    slug: "cucumber-mint-cooler",
    description: "Cucumber, mint, lime, and soda over crushed ice.",
    price: 8,
    imageUrl: "/images/beverage.jpg",
    isAvailable: true,
    isFeatured: false,
    allergens: [],
    dietaryTags: ["vegan", "gluten-free"],
    calories: 90,
    prepTimeMinutes: 3,
  },
  // Specials (4)
  {
    id: "dish_27",
    categoryId: "cat_specials",
    name: "Chef's Tasting Plate",
    slug: "chefs-tasting-plate",
    description:
      "A curated selection of seasonal small bites from the kitchen.",
    price: 32,
    imageUrl: "/images/special.jpg",
    isAvailable: true,
    isFeatured: true,
    allergens: ["gluten", "dairy", "nuts"],
    dietaryTags: [],
    calories: 650,
    prepTimeMinutes: 20,
  },
  {
    id: "dish_28",
    categoryId: "cat_specials",
    name: "Seared Duck Breast",
    slug: "seared-duck-breast",
    description:
      "Duck breast with cherry reduction, parsnip, and wilted greens.",
    price: 38,
    imageUrl: "/images/special.jpg",
    isAvailable: true,
    isFeatured: true,
    allergens: [],
    dietaryTags: ["gluten-free"],
    calories: 700,
    prepTimeMinutes: 26,
  },
  {
    id: "dish_29",
    categoryId: "cat_specials",
    name: "Truffle Garden Gnocchi",
    slug: "truffle-garden-gnocchi",
    description:
      "Potato gnocchi, wild mushrooms, black truffle cream, and herbs.",
    price: 29,
    imageUrl: "/images/special.jpg",
    isAvailable: true,
    isFeatured: false,
    allergens: ["gluten", "dairy", "egg"],
    dietaryTags: ["vegetarian"],
    calories: 610,
    prepTimeMinutes: 18,
  },
  {
    id: "dish_30",
    categoryId: "cat_specials",
    name: "Charred Octopus",
    slug: "charred-octopus",
    description:
      "Tender octopus with smoked paprika, potato, and lemon emulsion.",
    price: 31,
    imageUrl: "/images/special.jpg",
    isAvailable: false,
    isFeatured: false,
    allergens: ["molluscs"],
    dietaryTags: ["gluten-free"],
    calories: 430,
    prepTimeMinutes: 22,
  },
];

async function main() {
  await prisma.restaurant.upsert({
    where: { id: restaurantId },
    update: {
      name: "OLIVÉRA",
      slug: "olivera-demo",
      address: "124 Market Street (Fictional Demo Address), Portland, OR 97205",
      phone: "(503) 555-0142 (Demo)",
      email: "hello@olivera.demo",
      timezone: "America/Los_Angeles",
    },
    create: {
      id: restaurantId,
      name: "OLIVÉRA",
      slug: "olivera-demo",
      address: "124 Market Street (Fictional Demo Address), Portland, OR 97205",
      phone: "(503) 555-0142 (Demo)",
      email: "hello@olivera.demo",
      timezone: "America/Los_Angeles",
    },
  });

  for (const c of categories) {
    await prisma.category.upsert({
      where: { id: c.id },
      update: { ...c, restaurantId },
      create: { ...c, restaurantId },
    });
  }

  for (const d of dishes) {
    await prisma.dish.upsert({
      where: { id: d.id },
      update: {
        restaurantId,
        categoryId: d.categoryId,
        name: d.name,
        slug: d.slug,
        description: d.description,
        price: d.price,
        imageUrl: d.imageUrl,
        isAvailable: d.isAvailable,
        isFeatured: d.isFeatured,
        allergens: JSON.stringify(d.allergens),
        dietaryTags: JSON.stringify(d.dietaryTags),
        calories: d.calories,
        prepTimeMinutes: d.prepTimeMinutes,
      },
      create: {
        id: d.id,
        restaurantId,
        categoryId: d.categoryId,
        name: d.name,
        slug: d.slug,
        description: d.description,
        price: d.price,
        imageUrl: d.imageUrl,
        isAvailable: d.isAvailable,
        isFeatured: d.isFeatured,
        allergens: JSON.stringify(d.allergens),
        dietaryTags: JSON.stringify(d.dietaryTags),
        calories: d.calories,
        prepTimeMinutes: d.prepTimeMinutes,
      },
    });
  }

  const modifierGroups = [
    {
      id: "mg_salmon_portion",
      dishId: "dish_06",
      name: "Portion",
      required: true,
      minSelect: 1,
      maxSelect: 1,
      sortOrder: 1,
    },
    {
      id: "mg_salmon_addons",
      dishId: "dish_06",
      name: "Add-ons",
      required: false,
      minSelect: 0,
      maxSelect: 3,
      sortOrder: 2,
    },
    {
      id: "mg_risotto_addons",
      dishId: "dish_12",
      name: "Add-ons",
      required: false,
      minSelect: 0,
      maxSelect: 3,
      sortOrder: 1,
    },
    {
      id: "mg_tart_addons",
      dishId: "dish_17",
      name: "Add-ons",
      required: false,
      minSelect: 0,
      maxSelect: 2,
      sortOrder: 1,
    },
    {
      id: "mg_chicken_portion",
      dishId: "dish_07",
      name: "Portion",
      required: true,
      minSelect: 1,
      maxSelect: 1,
      sortOrder: 1,
    },
    {
      id: "mg_shortrib_portion",
      dishId: "dish_09",
      name: "Portion",
      required: true,
      minSelect: 1,
      maxSelect: 1,
      sortOrder: 1,
    },
    {
      id: "mg_risotto_portion",
      dishId: "dish_12",
      name: "Portion",
      required: true,
      minSelect: 1,
      maxSelect: 1,
      sortOrder: 0,
    },
    {
      id: "mg_tagliatelle_portion",
      dishId: "dish_13",
      name: "Portion",
      required: true,
      minSelect: 1,
      maxSelect: 1,
      sortOrder: 0,
    },
  ];
  for (const g of modifierGroups) {
    await prisma.modifierGroup.upsert({
      where: { id: g.id },
      update: g,
      create: g,
    });
  }

  const modifiers = [
    {
      id: "mod_salmon_std",
      groupId: "mg_salmon_portion",
      name: "Standard",
      priceDelta: 0,
      sortOrder: 1,
    },
    {
      id: "mod_salmon_large",
      groupId: "mg_salmon_portion",
      name: "Large (+$6)",
      priceDelta: 6,
      sortOrder: 2,
    },
    {
      id: "mod_salmon_asparagus",
      groupId: "mg_salmon_addons",
      name: "Extra asparagus",
      priceDelta: 3,
      sortOrder: 1,
    },
    {
      id: "mod_salmon_butter",
      groupId: "mg_salmon_addons",
      name: "Lemon butter sauce",
      priceDelta: 2,
      sortOrder: 2,
    },
    {
      id: "mod_risotto_truffle",
      groupId: "mg_risotto_addons",
      name: "Extra truffle",
      priceDelta: 5,
      sortOrder: 1,
    },
    {
      id: "mod_risotto_parm",
      groupId: "mg_risotto_addons",
      name: "Extra parmesan",
      priceDelta: 2,
      sortOrder: 2,
    },
    {
      id: "mod_tart_icecream",
      groupId: "mg_tart_addons",
      name: "Vanilla ice cream",
      priceDelta: 3,
      sortOrder: 1,
    },
    {
      id: "mod_tart_berries",
      groupId: "mg_tart_addons",
      name: "Extra berries",
      priceDelta: 2,
      sortOrder: 2,
    },
    // Chicken portions
    {
      id: "mod_chicken_std",
      groupId: "mg_chicken_portion",
      name: "Standard",
      priceDelta: 0,
      sortOrder: 1,
    },
    {
      id: "mod_chicken_large",
      groupId: "mg_chicken_portion",
      name: "Large (+$5)",
      priceDelta: 5,
      sortOrder: 2,
    },
    // Short rib portions
    {
      id: "mod_shortrib_std",
      groupId: "mg_shortrib_portion",
      name: "Standard",
      priceDelta: 0,
      sortOrder: 1,
    },
    {
      id: "mod_shortrib_large",
      groupId: "mg_shortrib_portion",
      name: "Large (+$8)",
      priceDelta: 8,
      sortOrder: 2,
    },
    // Risotto portions
    {
      id: "mod_risotto_half",
      groupId: "mg_risotto_portion",
      name: "Half Portion",
      priceDelta: -4,
      sortOrder: 1,
    },
    {
      id: "mod_risotto_full",
      groupId: "mg_risotto_portion",
      name: "Full Portion",
      priceDelta: 0,
      sortOrder: 2,
    },
    // Tagliatelle portions
    {
      id: "mod_tag_single",
      groupId: "mg_tagliatelle_portion",
      name: "Single",
      priceDelta: 0,
      sortOrder: 1,
    },
    {
      id: "mod_tag_double",
      groupId: "mg_tagliatelle_portion",
      name: "Double (+$9)",
      priceDelta: 9,
      sortOrder: 2,
    },
  ];
  for (const m of modifiers) {
    await prisma.modifier.upsert({ where: { id: m.id }, update: m, create: m });
  }

  const tables = [
    { number: 1, capacity: 2, location: "Window" },
    { number: 2, capacity: 2, location: "Window" },
    { number: 3, capacity: 4, location: "Main floor" },
    { number: 4, capacity: 4, location: "Main floor" },
    { number: 5, capacity: 6, location: "Booth" },
    { number: 6, capacity: 6, location: "Patio" },
    { number: 7, capacity: 8, location: "Private" },
    { number: 8, capacity: 2, location: "Bar" },
  ];
  for (const t of tables) {
    await prisma.table.upsert({
      where: { restaurantId_number: { restaurantId, number: t.number } },
      update: { capacity: t.capacity, location: t.location },
      create: {
        restaurantId,
        number: t.number,
        capacity: t.capacity,
        location: t.location,
        status: "AVAILABLE",
      },
    });
  }

  // Staff (demo)
  const demoPassword = "Demo123!";
  const { hash: hashPassword } = await import("bcryptjs").then((m) => ({
    hash: m.hash,
  }));
  const passwordHash = await hashPassword(demoPassword, 10);
  const staff = [
    {
      id: "staff_admin",
      name: "Demo Admin",
      email: "admin@olivera.demo",
      role: "ADMIN" as const,
    },
    {
      id: "staff_cashier",
      name: "Demo Cashier",
      email: "cashier@olivera.demo",
      role: "CASHIER" as const,
    },
    {
      id: "staff_kitchen",
      name: "Demo Kitchen",
      email: "kitchen@olivera.demo",
      role: "KITCHEN" as const,
    },
  ];
  for (const s of staff) {
    await prisma.staff.upsert({
      where: { email: s.email },
      update: {
        name: s.name,
        role: s.role,
        restaurantId,
        isActive: true,
        passwordHash,
      },
      create: {
        id: s.id,
        restaurantId,
        name: s.name,
        email: s.email,
        role: s.role,
        isActive: true,
        passwordHash,
      },
    });
  }

  // Inventory (demo)
  const inventory = [
    {
      name: "Olive Oil",
      sku: "INV-OO",
      unit: "L",
      quantityOnHand: 12,
      reorderLevel: 4,
      cost: 8,
    },
    {
      name: "Arborio Rice",
      sku: "INV-AR",
      unit: "kg",
      quantityOnHand: 6,
      reorderLevel: 2,
      cost: 5,
    },
    {
      name: "Dark Chocolate",
      sku: "INV-DC",
      unit: "kg",
      quantityOnHand: 3,
      reorderLevel: 1,
      cost: 12,
    },
  ];
  for (const inv of inventory) {
    await prisma.inventoryItem.upsert({
      where: { restaurantId_sku: { restaurantId, sku: inv.sku } },
      update: {
        quantityOnHand: inv.quantityOnHand,
        reorderLevel: inv.reorderLevel,
        cost: inv.cost,
      },
      create: { restaurantId, ...inv },
    });
  }

  // Reservations (demo enquiries)
  const existingRes = await prisma.reservationRequest.findFirst({
    where: { email: "guest@demo.example" },
  });
  if (!existingRes) {
    await prisma.reservationRequest.create({
      data: {
        name: "Demo Guest",
        email: "guest@demo.example",
        phone: "555-0100",
        requestedDate: new Date(Date.now() + 86400000 * 3),
        requestedTime: "19:00",
        partySize: 4,
        specialRequests: "Window seat preferred (demo)",
        status: "PENDING",
      },
    });
  }

  // Promotions (demo)
  const existingPromo = await prisma.promotion.findFirst({
    where: { title: "Seasonal Tasting Menu" },
  });
  if (!existingPromo) {
    await prisma.promotion.create({
      data: {
        restaurantId,
        title: "Seasonal Tasting Menu",
        description: "A curated multi-course experience (demo).",
        code: "TASTE10",
        type: "PERCENT",
        value: 10,
        minOrderValue: 50,
        startsAt: new Date(Date.now() - 86400000),
        endsAt: new Date(Date.now() + 86400000 * 30),
        isActive: true,
      },
    });
  }

  // Ingredient categories
  const ingCats = [
    { id: "ic_produce", name: "Produce", slug: "produce" },
    { id: "ic_pantry", name: "Pantry", slug: "pantry" },
    { id: "ic_dairy", name: "Dairy", slug: "dairy" },
  ];
  for (const c of ingCats) {
    await prisma.ingredientCategory.upsert({
      where: { restaurantId_slug: { restaurantId, slug: c.slug } },
      update: { name: c.name },
      create: { restaurantId, ...c },
    });
  }

  // Ingredients
  const ingredients = [
    {
      id: "ing_salmon",
      categoryId: "ic_produce",
      name: "Salmon Fillet",
      sku: "ING-SAL",
      unit: "kg",
      quantityOnHand: 5,
      reorderLevel: 1,
      costPerUnit: 12,
    },
    {
      id: "ing_rice",
      categoryId: "ic_pantry",
      name: "Arborio Rice",
      sku: "ING-RICE",
      unit: "kg",
      quantityOnHand: 10,
      reorderLevel: 2,
      costPerUnit: 4,
    },
    {
      id: "ing_mushroom",
      categoryId: "ic_produce",
      name: "Wild Mushrooms",
      sku: "ING-MUSH",
      unit: "kg",
      quantityOnHand: 3,
      reorderLevel: 1,
      costPerUnit: 8,
    },
    {
      id: "ing_chocolate",
      categoryId: "ic_pantry",
      name: "Dark Chocolate",
      sku: "ING-CHOC",
      unit: "kg",
      quantityOnHand: 2,
      reorderLevel: 0.5,
      costPerUnit: 15,
    },
    {
      id: "ing_cream",
      categoryId: "ic_dairy",
      name: "Heavy Cream",
      sku: "ING-CREAM",
      unit: "litre",
      quantityOnHand: 4,
      reorderLevel: 1,
      costPerUnit: 3,
    },
  ];
  for (const ing of ingredients) {
    await prisma.ingredient.upsert({
      where: { restaurantId_sku: { restaurantId, sku: ing.sku } },
      update: {
        quantityOnHand: ing.quantityOnHand,
        costPerUnit: ing.costPerUnit,
        reorderLevel: ing.reorderLevel,
      },
      create: { restaurantId, ...ing, reorderQty: 2, isActive: true },
    });
  }

  // Recipes for a couple dishes
  const recipeSalmon = await prisma.recipe.upsert({
    where: { dishId: "dish_06" },
    update: {},
    create: {
      dishId: "dish_06",
      name: "Citrus Herb Salmon Recipe",
      servings: 1,
    },
  });
  await prisma.recipeIngredient.deleteMany({
    where: { recipeId: recipeSalmon.id },
  });
  await prisma.recipeIngredient.create({
    data: {
      recipeId: recipeSalmon.id,
      ingredientId: "ing_salmon",
      quantity: 0.25,
      unit: "kg",
      optional: false,
    },
  });

  const recipeRisotto = await prisma.recipe.upsert({
    where: { dishId: "dish_12" },
    update: {},
    create: {
      dishId: "dish_12",
      name: "Wild Mushroom Risotto Recipe",
      servings: 1,
    },
  });
  await prisma.recipeIngredient.deleteMany({
    where: { recipeId: recipeRisotto.id },
  });
  await prisma.recipeIngredient.createMany({
    data: [
      {
        recipeId: recipeRisotto.id,
        ingredientId: "ing_rice",
        quantity: 0.15,
        unit: "kg",
        optional: false,
      },
      {
        recipeId: recipeRisotto.id,
        ingredientId: "ing_mushroom",
        quantity: 0.1,
        unit: "kg",
        optional: false,
      },
      {
        recipeId: recipeRisotto.id,
        ingredientId: "ing_cream",
        quantity: 0.05,
        unit: "litre",
        optional: true,
      },
    ],
  });

  console.log(
    `Seeded ${categories.length} categories, ${dishes.length} dishes, ${modifierGroups.length} modifier groups, ${modifiers.length} modifiers, ${tables.length} tables, ${staff.length} staff, ${inventory.length} inventory, promotions, ingredients.`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
