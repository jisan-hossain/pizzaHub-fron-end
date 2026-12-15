export const MENU_CATEGORIES = [
  "Classic Pizzas",
  "Vegetarian Pizzas",
  "Meat Lovers",
  "Specialty / Gourmet Pizzas",
  "Sides & Appetizers",
  "Beverages & Desserts",
] as const;

export const CATEGORY_META: Record<
  string,
  { shortLabel: string; description: string; image: string; accent: string }
> = {
  "Classic Pizzas": {
    shortLabel: "Classic Pizzas",
    description: "Timeless tomato, mozzarella and basil favorites baked to golden perfection.",
    image:
      "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=900&q=80",
    accent: "from-red-500/85",
  },
  "Vegetarian Pizzas": {
    shortLabel: "Vegetarian Pizzas",
    description: "Garden-fresh toppings, roasted vegetables and creamy cheeses for every veggie lover.",
    image:
      "https://images.unsplash.com/photo-1571407970349-bc81e7e96d47?auto=format&fit=crop&w=900&q=80",
    accent: "from-emerald-600/85",
  },
  "Meat Lovers": {
    shortLabel: "Meat Lovers",
    description: "Smoky pepperoni, seasoned beef, chicken and bacon piled high on every slice.",
    image:
      "https://images.unsplash.com/photo-1628840042765-356cda07504e?auto=format&fit=crop&w=900&q=80",
    accent: "from-orange-600/85",
  },
  "Specialty / Gourmet Pizzas": {
    shortLabel: "Specialty Pizzas",
    description: "Chef-crafted recipes with bold sauces, artisan cheeses and premium toppings.",
    image:
      "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=900&q=80",
    accent: "from-amber-600/85",
  },
  "Sides & Appetizers": {
    shortLabel: "Sides & Appetizers",
    description: "Crispy garlic breads, loaded fries and dippable bites to complete your feast.",
    image:
      "https://images.unsplash.com/photo-1541592106381-b31e9677c0e5?auto=format&fit=crop&w=900&q=80",
    accent: "from-yellow-600/85",
  },
  "Beverages & Desserts": {
    shortLabel: "Beverages & Desserts",
    description: "Ice-cold drinks and sweet finishes that make every pizza night memorable.",
    image:
      "https://images.unsplash.com/photo-1551024506-0bccd828d307?auto=format&fit=crop&w=900&q=80",
    accent: "from-rose-600/85",
  },
};

export const HERO_IMAGE =
  "https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=1600&q=85";

export const ORDER_STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
  accepted: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300",
  rejected: "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300",
  cancelled: "bg-slate-200 text-slate-700 dark:bg-slate-500/20 dark:text-slate-300",
};

export const MENU_STATUS_STYLES: Record<string, string> = {
  pending: "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
  approved: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300",
  rejected: "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300",
  inactive: "bg-slate-200 text-slate-700 dark:bg-slate-500/20 dark:text-slate-300",
};

export const ROLE_LABELS: Record<string, string> = {
  customer: "Customer",
  vendor: "Vendor",
  admin: "Admin",
};
