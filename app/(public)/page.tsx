"use client";

import * as React from "react";
import { SafeImage } from "@/components/ui/safe-image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BadgeCheck,
  ChefHat,
  Clock,
  Crown,
  HeartHandshake,
  Search,
  ShoppingBag,
  Sparkles,
  Store,
  Truck,
  Utensils,
} from "lucide-react";

import { MenuItemCard } from "@/components/site/menu-item-card";
import { ErrorState, MenuGridSkeleton } from "@/components/site/state-panel";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { apiFetch, getErrorMessage } from "@/lib/api";
import { CATEGORY_META, HERO_IMAGE, MENU_CATEGORIES } from "@/lib/constants";
import type { MenuItem } from "@/lib/types";

const steps = [
  {
    icon: Search,
    title: "Find your craving",
    description: "Browse local restaurants and explore pizzas by category, price range or location.",
  },
  {
    icon: ShoppingBag,
    title: "Place your order",
    description: "Pick your favorite dish, share your delivery details and send the order in seconds.",
  },
  {
    icon: Truck,
    title: "Track it to your door",
    description: "The restaurant accepts your order and you follow every status update in your dashboard.",
  },
];

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.08 } },
};

const itemAnimation = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: "easeOut" as const } },
};

export default function HomePage() {
  const router = useRouter();
  const [search, setSearch] = React.useState("");
  const [featured, setFeatured] = React.useState<MenuItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const loadFeatured = React.useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<{ items: MenuItem[] }>("/api/menu-items/featured?limit=6");
      setFeatured(data.items || []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadFeatured();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadFeatured]);

  const handleSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const query = search.trim();
    router.push(query ? `/menu?search=${encodeURIComponent(query)}` : "/menu");
  };

  return (
    <>
      {/* Hero */}
      <section className="hero-glow relative overflow-hidden">
        <div className="container-page relative grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-[1.05fr_0.95fr] lg:py-20">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: "easeOut" }}
            className="space-y-7"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-3.5 py-1.5 text-xs font-semibold text-primary">
              <Sparkles className="size-3.5" />
              Local pizzerias, delivered with love
            </span>
            <div className="space-y-4">
              <h1 className="font-heading text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
                Hot, fresh pizza
                <br />
                <span className="text-gradient-brand">from your neighborhood</span>
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                Discover handcrafted pizzas from local restaurants near you. Browse real menus, order
                in a few clicks and follow every step from the oven to your doorstep.
              </p>
            </div>

            <form onSubmit={handleSearch} className="flex max-w-xl flex-col gap-2.5 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search pizza, toppings, restaurants..."
                  aria-label="Search the menu"
                  className="h-11 rounded-xl border-border/80 bg-background/85 pl-10 text-sm shadow-sm"
                />
              </div>
              <Button type="submit" size="lg" className="h-11 rounded-xl px-5 shadow-lg shadow-primary/20">
                Find my pizza
                <ArrowRight className="size-4" />
              </Button>
            </form>

            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-2">
                <BadgeCheck className="size-4 text-primary" /> Admin-approved menus
              </span>
              <span className="inline-flex items-center gap-2">
                <Store className="size-4 text-primary" /> Local independent restaurants
              </span>
              <span className="inline-flex items-center gap-2">
                <Clock className="size-4 text-primary" /> Order status updates
              </span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6, delay: 0.1, ease: "easeOut" }}
            className="relative"
          >
            <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] border border-white/40 shadow-2xl shadow-primary/20">
              <SafeImage
                src={HERO_IMAGE}
                alt="Freshly baked pizza with melted cheese and basil"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-3 rounded-2xl border border-white/25 bg-background/85 p-3.5 shadow-lg backdrop-blur-lg sm:bottom-5 sm:left-5 sm:right-5">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-orange-500 text-white">
                    <Utensils className="size-5" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold">Made fresh by local chefs</p>
                    <p className="text-xs text-muted-foreground">Approved kitchen listings only</p>
                  </div>
                </div>
                <span className="hidden rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-600 sm:inline-flex dark:text-emerald-400">
                  Open now
                </span>
              </div>
            </div>
            <div className="absolute -left-3 -top-4 hidden rotate-[-6deg] rounded-2xl border border-border/70 bg-card px-4 py-3 shadow-xl sm:block">
              <p className="flex items-center gap-2 text-xs font-semibold">
                <Crown className="size-4 text-amber-500" /> Featured pizzerias
              </p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">Premium partner kitchens</p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Categories */}
      <section className="section-padding pt-6 sm:pt-10">
        <div className="container-page">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Explore the menu</p>
              <h2 className="mt-2 font-heading text-3xl font-bold sm:text-4xl">What are you craving?</h2>
            </div>
            <Button variant="outline" className="self-start rounded-xl sm:self-auto" render={<Link href="/menu" />}>
              View full menu
              <ArrowRight className="size-4" />
            </Button>
          </div>

          <motion.div
            variants={container}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: "-80px" }}
            className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            {MENU_CATEGORIES.map((category) => {
              const meta = CATEGORY_META[category];
              return (
                <motion.div key={category} variants={itemAnimation}>
                  <Link
                    href={`/menu?category=${encodeURIComponent(category)}`}
                    className="group relative block h-48 overflow-hidden rounded-2xl border border-border/60 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
                  >
                    <SafeImage
                      src={meta.image}
                      alt={category}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-5">
                      <h3 className="font-heading text-lg font-semibold text-white">{meta.shortLabel}</h3>
                      <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-white/80">{meta.description}</p>
                    </div>
                    <span className="absolute right-4 top-4 flex size-8 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-md transition-transform duration-300 group-hover:translate-x-0.5">
                      <ArrowRight className="size-4" />
                    </span>
                  </Link>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* Featured */}
      <section className="section-padding bg-muted/30 pt-6 sm:pt-10">
        <div className="container-page">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Fresh from the oven</p>
              <h2 className="mt-2 font-heading text-3xl font-bold sm:text-4xl">Featured pizzas</h2>
              <p className="mt-2 max-w-xl text-sm text-muted-foreground">
                A handpicked taste of what local kitchens are baking right now. Premium partners get
                featured placement first.
              </p>
            </div>
            <Button variant="outline" className="self-start rounded-xl sm:self-auto" render={<Link href="/menu" />}>
              Browse all dishes
              <ArrowRight className="size-4" />
            </Button>
          </div>

          <div className="mt-8">
            {loading ? (
              <MenuGridSkeleton count={6} />
            ) : error ? (
              <ErrorState message={error} onRetry={loadFeatured} />
            ) : featured.length === 0 ? (
              <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-card/60 px-6 py-14 text-center">
                <ChefHat className="mb-3 size-10 text-primary" />
                <h3 className="font-heading text-lg font-semibold">No dishes on the menu yet</h3>
                <p className="mt-1 max-w-md text-sm text-muted-foreground">
                  Our partner kitchens are preparing their menus. Check back soon or join as a vendor
                  to showcase your pizzas.
                </p>
                <Button className="mt-5" render={<Link href="/signup?role=vendor" />}>
                  Join as a vendor
                </Button>
              </div>
            ) : (
              <motion.div
                variants={container}
                initial="hidden"
                whileInView="show"
                viewport={{ once: true, margin: "-60px" }}
                className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3"
              >
                {featured.map((menuItem) => (
                  <motion.div key={menuItem.id} variants={itemAnimation}>
                    <MenuItemCard item={menuItem} className="h-full" />
                  </motion.div>
                ))}
              </motion.div>
            )}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="section-padding scroll-mt-20">
        <div className="container-page">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Simple as one, two, three</p>
            <h2 className="mt-2 font-heading text-3xl font-bold sm:text-4xl">How PizzaHub works</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
              No phone calls, no confusion. Just real menus from local restaurants and clear order
              updates from start to finish.
            </p>
          </div>

          <motion.div
            variants={container}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, margin: "-80px" }}
            className="mt-10 grid gap-5 md:grid-cols-3"
          >
            {steps.map((step, index) => (
              <motion.div key={step.title} variants={itemAnimation}>
                <Card className="relative h-full overflow-hidden border-border/70 bg-card/85">
                  <CardContent className="space-y-3 p-6">
                    <div className="flex items-center justify-between">
                      <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                        <step.icon className="size-5.5" />
                      </span>
                      <span className="font-heading text-4xl font-bold text-primary/15">0{index + 1}</span>
                    </div>
                    <h3 className="font-heading text-lg font-semibold">{step.title}</h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">{step.description}</p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Vendor CTA */}
      <section className="pb-16 sm:pb-20">
        <div className="container-page">
          <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[oklch(0.27_0.06_32)] via-[oklch(0.32_0.1_32)] to-[oklch(0.48_0.17_45)] px-6 py-10 text-white shadow-2xl shadow-primary/20 sm:px-10 sm:py-12 lg:px-14">
            <div className="absolute -right-16 -top-20 size-72 rounded-full bg-orange-400/20 blur-3xl" />
            <div className="absolute -bottom-24 left-1/3 size-72 rounded-full bg-red-400/20 blur-3xl" />
            <div className="relative grid items-center gap-8 lg:grid-cols-[1.15fr_0.85fr]">
              <div className="space-y-4">
                <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold backdrop-blur">
                  <Store className="size-3.5" /> For restaurant owners
                </span>
                <h2 className="font-heading text-3xl font-bold leading-tight sm:text-4xl">
                  Grow your pizzeria with a menu that works as hard as you do.
                </h2>
                <p className="max-w-xl text-sm leading-relaxed text-white/80 sm:text-base">
                  Start free with up to three active menu items. Go Premium once for unlimited dishes,
                  a standout badge and featured placement across PizzaHub — with no recurring fees.
                </p>
                <div className="flex flex-wrap gap-3 pt-1">
                  <Button
                    size="lg"
                    className="rounded-xl bg-white text-[oklch(0.3_0.08_35)] hover:bg-white/90"
                    render={<Link href="/signup?role=vendor" />}
                  >
                    Open your restaurant
                    <ArrowRight className="size-4" />
                  </Button>
                  <Button
                    size="lg"
                    variant="outline"
                    className="rounded-xl border-white/30 bg-white/5 text-white hover:bg-white/15 hover:text-white"
                    render={<Link href="/menu" />}
                  >
                    See what&apos;s cooking
                  </Button>
                </div>
              </div>

              <div className="grid gap-3">
                <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
                  <p className="flex items-center gap-2 text-sm font-semibold">
                    <Sparkles className="size-4 text-amber-300" /> Free plan to get started
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-white/75">
                    List up to 3 active menu items and get discovered by local pizza lovers — no upfront cost.
                  </p>
                </div>
                <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
                  <p className="flex items-center gap-2 text-sm font-semibold">
                    <Crown className="size-4 text-amber-300" /> Lifetime Premium upgrade
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-white/75">
                    One secure payment unlocks unlimited menu items, a Premium badge and priority featured placement.
                  </p>
                </div>
                <div className="rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
                  <p className="flex items-center gap-2 text-sm font-semibold">
                    <HeartHandshake className="size-4 text-amber-300" /> Built for local kitchens
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-white/75">
                    Manage orders, accept or decline requests and keep your menu fresh from one simple dashboard.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
