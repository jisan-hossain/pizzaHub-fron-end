import Link from "next/link";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { Logo } from "@/components/site/logo";
import { MENU_CATEGORIES } from "@/lib/constants";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-border/70 bg-card/60">
      <div className="container-page grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-4">
          <Logo />
          <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
            Connecting hungry pizza lovers with local restaurants. Hot, fresh and delivered right to
            your door — one slice at a time.
          </p>
          <div className="inline-flex items-center gap-2 rounded-full border border-border/70 bg-background/70 px-3 py-1.5 text-xs font-medium text-muted-foreground">
            <Clock className="size-3.5 text-primary" />
            Open daily for orders
          </div>
        </div>

        <div>
          <h3 className="font-heading text-sm font-semibold uppercase tracking-wide text-foreground">
            Explore
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
            <li>
              <Link href="/" className="transition-colors hover:text-primary">
                Home
              </Link>
            </li>
            <li>
              <Link href="/menu" className="transition-colors hover:text-primary">
                Full menu
              </Link>
            </li>
            <li>
              <Link href="/signup?role=vendor" className="transition-colors hover:text-primary">
                Partner as a vendor
              </Link>
            </li>
            <li>
              <Link href="/login" className="transition-colors hover:text-primary">
                Vendor login
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="font-heading text-sm font-semibold uppercase tracking-wide text-foreground">
            Categories
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm text-muted-foreground">
            {MENU_CATEGORIES.slice(0, 5).map((category) => (
              <li key={category}>
                <Link
                  href={`/menu?category=${encodeURIComponent(category)}`}
                  className="transition-colors hover:text-primary"
                >
                  {category}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="font-heading text-sm font-semibold uppercase tracking-wide text-foreground">
            Get in touch
          </h3>
          <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
            <li className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
              Local restaurants in your city
            </li>
            <li className="flex items-start gap-2.5">
              <Mail className="mt-0.5 size-4 shrink-0 text-primary" />
              support@pizzahub.example
            </li>
            <li className="flex items-start gap-2.5">
              <Phone className="mt-0.5 size-4 shrink-0 text-primary" />
              +1 (555) 010-2026
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-border/70">
        <div className="container-page flex flex-col items-center justify-between gap-3 py-5 text-xs text-muted-foreground sm:flex-row">
          <p>© {new Date().getFullYear()} PizzaHub. All rights reserved.</p>
          <p>Built for local pizzerias and the people who love them.</p>
        </div>
      </div>
    </footer>
  );
}
