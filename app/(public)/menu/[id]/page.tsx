"use client";

import * as React from "react";
import { SafeImage } from "@/components/ui/safe-image";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Crown,
  Loader2,
  MapPin,
  MessageSquareText,
  Phone,
  Pizza,
  ShieldCheck,
  ShoppingBag,
  Store,
  UserRound,
} from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";

import { useSessionContext } from "@/components/providers/session-provider";
import { OrderStatusTimeline } from "@/components/site/order-status-timeline";
import { ErrorState } from "@/components/site/state-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch, getErrorMessage } from "@/lib/api";
import { formatCurrency, formatDate, toDateInputValue } from "@/lib/format";
import type { MenuItem, Order } from "@/lib/types";

export default function MenuItemDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const itemId = params?.id;
  const { user, loading: sessionLoading } = useSessionContext();

  const [item, setItem] = React.useState<MenuItem | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [activeImage, setActiveImage] = React.useState(0);

  const [deliveryDate, setDeliveryDate] = React.useState(toDateInputValue(1));
  const [deliveryAddress, setDeliveryAddress] = React.useState("");
  const [message, setMessage] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);
  const [placedOrder, setPlacedOrder] = React.useState<Order | null>(null);

  const loadItem = React.useCallback(async () => {
    if (!itemId) return;
    await Promise.resolve();
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<{ item: MenuItem }>(`/api/menu-items/${itemId}`);
      setItem(data.item);
      setActiveImage(0);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [itemId]);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadItem();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadItem]);

  const handleOrder = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!item) return;
    if (!deliveryAddress.trim()) {
      toast.error("Please enter a delivery address.");
      return;
    }
    if (deliveryAddress.trim().length < 8) {
      toast.error("Delivery address must be at least 8 characters.");
      return;
    }
    if (!deliveryDate) {
      toast.error("Please choose a delivery date.");
      return;
    }
    setSubmitting(true);
    try {
      const data = await apiFetch<{ order: Order }>("/api/orders", {
        method: "POST",
        body: {
          itemId: item.id,
          deliveryDate,
          deliveryAddress: deliveryAddress.trim(),
          message: message.trim(),
        },
      });
      setPlacedOrder(data.order);
      toast.success("Order placed! The kitchen will review it shortly.");
      setDeliveryAddress("");
      setMessage("");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="container-page py-10">
        <Skeleton className="h-4 w-36" />
        <div className="mt-6 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-4">
            <Skeleton className="aspect-[4/3] w-full rounded-3xl" />
            <div className="flex gap-2">
              <Skeleton className="size-20 rounded-xl" />
              <Skeleton className="size-20 rounded-xl" />
            </div>
          </div>
          <div className="space-y-4">
            <Skeleton className="h-6 w-28 rounded-full" />
            <Skeleton className="h-10 w-3/4" />
            <Skeleton className="h-7 w-24" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
            <Skeleton className="h-28 w-full rounded-2xl" />
            <Skeleton className="h-11 w-full rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !item) {
    return (
      <div className="container-page py-16">
        <ErrorState
          title="Dish not available"
          message={error || "This dish may have been removed, hidden for review or marked unavailable."}
          onRetry={loadItem}
        />
        <div className="mt-6 text-center">
          <Button variant="outline" render={<Link href="/menu" />}>
            <ArrowLeft className="size-4" /> Back to menu
          </Button>
        </div>
      </div>
    );
  }

  const vendor = item.vendor;
  const vendorName = vendor?.businessName || vendor?.name || "PizzaHub Kitchen";
  const vendorImage = vendor && "restaurantImage" in vendor && vendor.restaurantImage ? vendor.restaurantImage : vendor?.image;
  const vendorLocation = vendor?.location || item.location;
  const vendorDescription = vendor?.description || "";
  const isPremium = Boolean(vendor && "isPremium" in vendor && vendor.isPremium);
  const images = item.images?.length ? item.images : item.image ? [item.image] : [];
  const today = toDateInputValue(0);

  return (
    <div className="container-page py-8 sm:py-12">
      <nav className="mb-6 flex items-center gap-2 text-sm text-muted-foreground" aria-label="Breadcrumb">
        <Link href="/" className="transition-colors hover:text-primary">
          Home
        </Link>
        <span>/</span>
        <Link href="/menu" className="transition-colors hover:text-primary">
          Menu
        </Link>
        <span>/</span>
        <span className="truncate font-medium text-foreground">{item.itemName}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[1.08fr_0.92fr] lg:items-start">
        {/* Images & details */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="space-y-6"
        >
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl border border-border/60 bg-muted shadow-xl shadow-primary/10">
            {images[activeImage] ? (
              <SafeImage
                src={images[activeImage]}
                alt={item.itemName}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 55vw"
                className="object-cover"
              />
            ) : (
              <div className="flex size-full items-center justify-center text-primary">
                <Pizza className="size-20" />
              </div>
            )}
            <div className="absolute left-4 top-4 flex flex-wrap gap-2">
              <Badge className="border-0 bg-background/90 text-foreground shadow-sm backdrop-blur">
                {item.category}
              </Badge>
              {isPremium && (
                <Badge className="border-0 bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-sm">
                  <Crown className="size-3" /> Premium kitchen
                </Badge>
              )}
            </div>
          </div>

          {images.length > 1 && (
            <div className="flex flex-wrap gap-3">
              {images.map((image, index) => (
                <button
                  key={`${image}-${index}`}
                  type="button"
                  onClick={() => setActiveImage(index)}
                  className={`relative size-20 overflow-hidden rounded-xl border-2 transition-all ${
                    activeImage === index ? "border-primary ring-2 ring-primary/20" : "border-transparent opacity-70 hover:opacity-100"
                  }`}
                  aria-label={`View image ${index + 1}`}
                >
                  <SafeImage src={image} alt={`${item.itemName} image ${index + 1}`} fill sizes="80px" className="object-cover" />
                </button>
              ))}
            </div>
          )}

          <Card className="border-border/70 bg-card/85">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Store className="size-5 text-primary" /> About this kitchen
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="relative flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-primary/10 text-primary">
                  {vendorImage ? (
                    <SafeImage src={vendorImage} alt={vendorName} fill sizes="48px" className="object-cover" />
                  ) : (
                    <Store className="size-5" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-heading text-base font-semibold">{vendorName}</p>
                    {isPremium && (
                      <Badge className="border-0 bg-amber-500/15 text-amber-700 dark:text-amber-300">
                        <Crown className="size-3" /> Premium
                      </Badge>
                    )}
                  </div>
                  {vendorDescription && (
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{vendorDescription}</p>
                  )}
                </div>
              </div>
              <Separator />
              <div className="grid gap-2.5 text-sm text-muted-foreground sm:grid-cols-2">
                <span className="flex items-start gap-2">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
                  {vendorLocation || "Location shared by kitchen"}
                </span>
                {vendor && "phone" in vendor && vendor.phone ? (
                  <span className="flex items-start gap-2">
                    <Phone className="mt-0.5 size-4 shrink-0 text-primary" />
                    {vendor.phone}
                  </span>
                ) : null}
              </div>
              {vendor?.id && (
                <Button variant="outline" className="w-full sm:w-auto" render={<Link href={`/menu?search=${encodeURIComponent(vendorName)}`} />}>
                  <Store className="size-4" /> Explore more from this kitchen
                </Button>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Order panel */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.08 }}
          className="space-y-5 lg:sticky lg:top-24"
        >
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="secondary">{item.category}</Badge>
              <Badge className="border border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="size-3" /> Approved &amp; available
              </Badge>
            </div>
            <h1 className="font-heading text-3xl font-bold leading-tight sm:text-4xl">{item.itemName}</h1>
            <p className="font-heading text-3xl font-bold text-primary">{formatCurrency(item.price)}</p>
            <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">{item.description}</p>
            <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-3.5 text-primary" /> {item.location || vendorLocation}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="size-3.5 text-primary" /> Prices confirmed by kitchen
              </span>
            </div>
          </div>

          <Card className="border-border/70 bg-card/90 shadow-lg shadow-primary/5">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-lg">
                <ShoppingBag className="size-5 text-primary" /> Place your order
              </CardTitle>
            </CardHeader>
            <CardContent>
              {placedOrder ? (
                <div className="space-y-4 rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="size-4" /> Order placed successfully
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {placedOrder.itemName} for {formatCurrency(placedOrder.totalPrice)} is awaiting the
                    kitchen&apos;s response. You can follow the status in your orders dashboard.
                  </p>
                  <OrderStatusTimeline
                    status={placedOrder.status}
                    createdAt={placedOrder.createdAt}
                    updatedAt={placedOrder.updatedAt}
                    compact
                  />
                  <div className="flex flex-wrap gap-2">
                    <Button className="rounded-lg" render={<Link href="/dashboard/orders" />}>
                      Track my order
                    </Button>
                    <Button
                      variant="outline"
                      className="rounded-lg"
                      onClick={() => setPlacedOrder(null)}
                    >
                      Order again
                    </Button>
                  </div>
                </div>
              ) : sessionLoading ? (
                <div className="space-y-3">
                  <Skeleton className="h-10 w-full rounded-lg" />
                  <Skeleton className="h-24 w-full rounded-lg" />
                  <Skeleton className="h-10 w-full rounded-lg" />
                </div>
              ) : !user ? (
                <div className="space-y-4 rounded-xl border border-dashed border-border bg-muted/30 p-4 text-center">
                  <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                    <UserRound className="size-5" />
                  </div>
                  <div>
                    <p className="font-heading text-base font-semibold">Sign in to order</p>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      Customer accounts can place orders and follow every status update.
                    </p>
                  </div>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Button
                      className="flex-1 rounded-lg"
                      onClick={() => router.push(`/login?redirect=${encodeURIComponent(`/menu/${item.id}`)}`)}
                    >
                      Sign in
                    </Button>
                    <Button
                      variant="outline"
                      className="flex-1 rounded-lg"
                      render={<Link href={`/signup?role=customer&redirect=${encodeURIComponent(`/menu/${item.id}`)}`} />}
                    >
                      Create account
                    </Button>
                  </div>
                </div>
              ) : user.role !== "customer" ? (
                <div className="rounded-xl border border-border bg-muted/30 p-4 text-sm leading-relaxed text-muted-foreground">
                  You are signed in as a {user.role}. Only customer accounts can place food orders
                  {user.role === "vendor" ? " — vendors manage incoming orders from their dashboard." : "."}
                </div>
              ) : user.isBlocked ? (
                <div className="rounded-xl border border-destructive/25 bg-destructive/5 p-4 text-sm text-destructive">
                  Your account is currently blocked and cannot place orders. Please contact support.
                </div>
              ) : (
                <form onSubmit={handleOrder} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="delivery-date" className="flex items-center gap-1.5">
                      <CalendarDays className="size-3.5 text-primary" /> Delivery date
                    </Label>
                    <Input
                      id="delivery-date"
                      type="date"
                      required
                      min={today}
                      value={deliveryDate}
                      onChange={(event) => setDeliveryDate(event.target.value)}
                      className="rounded-lg"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="delivery-address" className="flex items-center gap-1.5">
                      <MapPin className="size-3.5 text-primary" /> Delivery address
                    </Label>
                    <Textarea
                      id="delivery-address"
                      required
                      rows={3}
                      minLength={8}
                      maxLength={400}
                      value={deliveryAddress}
                      onChange={(event) => setDeliveryAddress(event.target.value)}
                      placeholder="House / flat, road, area, city and any delivery notes"
                      className="resize-none rounded-lg"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="order-message" className="flex items-center gap-1.5">
                      <MessageSquareText className="size-3.5 text-primary" /> Message to kitchen{" "}
                      <span className="font-normal text-muted-foreground">(optional)</span>
                    </Label>
                    <Textarea
                      id="order-message"
                      rows={2}
                      maxLength={500}
                      value={message}
                      onChange={(event) => setMessage(event.target.value)}
                      placeholder="Extra napkins, ring the bell twice, allergies..."
                      className="resize-none rounded-lg"
                    />
                  </div>
                  <Separator />
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Total (set by kitchen)</span>
                    <span className="font-heading text-xl font-bold text-primary">{formatCurrency(item.price)}</span>
                  </div>
                  <Button type="submit" size="lg" disabled={submitting} className="h-11 w-full rounded-xl shadow-lg shadow-primary/20">
                    {submitting ? (
                      <>
                        <Loader2 className="size-4 animate-spin" /> Placing order...
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="size-4" /> Order now · {formatCurrency(item.price)}
                      </>
                    )}
                  </Button>
                  <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
                    No online payment needed for food orders — pay the restaurant as arranged. The
                    kitchen will accept or decline your request.
                  </p>
                </form>
              )}
            </CardContent>
          </Card>

          <p className="px-1 text-xs text-muted-foreground">
            Listed since {formatDate(item.createdAt)} · Status: {item.status}
          </p>
        </motion.div>
      </div>
    </div>
  );
}
