import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { getMenuItems } from "@/lib/menu";

export const metadata = {
  title: "OLIVÉRA — A Taste of Something Beautiful",
  description:
    "OLIVÉRA is a fictional demonstration restaurant offering a seasonal, contemporary menu.",
  openGraph: {
    title: "OLIVÉRA — A Taste of Something Beautiful",
    description: "A fictional demonstration restaurant with a seasonal menu.",
    type: "website",
  },
};

export default function HomePage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name: "OLIVÉRA (Demo)",
    description: "A fictional demonstration restaurant.",
    address: {
      "@type": "PostalAddress",
      streetAddress: "124 Market Street (Fictional Demo Address)",
      addressLocality: "Portland",
      addressRegion: "OR",
      postalCode: "97205",
      addressCountry: "US",
    },
    telephone: "+1-503-555-0142 (Demo)",
    servesCuisine: "Contemporary",
  };

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <section className="border-border bg-surface relative overflow-hidden border-b">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-24">
          <div className="flex flex-col justify-center gap-6">
            <Badge variant="secondary" className="w-fit">
              OLIVÉRA
            </Badge>
            <h1 className="text-text-primary max-w-xl text-4xl font-semibold tracking-tight sm:text-5xl lg:text-6xl">
              A Taste of Something Beautiful.
            </h1>
            <p className="text-text-secondary max-w-lg text-base leading-7 sm:text-lg">
              A modern restaurant experience shaped by restraint, seasonality,
              and craft — from the first glance at the menu to the last note of
              dessert.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/menu">
                <Button size="lg">Explore Menu</Button>
              </Link>
              <Link href="/reservations">
                <Button size="lg" variant="secondary">
                  Reserve a Table
                </Button>
              </Link>
            </div>
          </div>
          <div className="border-border bg-brand-background relative aspect-[4/5] w-full overflow-hidden rounded-xl border">
            <Image
              src="/images/hero.jpg"
              alt="Featured dish presentation"
              fill
              className="object-cover"
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
            />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
          <div>
            <p className="text-text-secondary text-sm font-medium">
              Our approach
            </p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight">
              Cooking with intention.
            </h2>
            <p className="text-text-secondary mt-4">
              OLIVÉRA is a fictional demonstration restaurant. Every detail —
              from the monochromatic identity to the seasonal menu — is designed
              to show how a premium digital dining experience can feel calm,
              clear, and considered.
            </p>
            <p className="text-text-secondary mt-4">
              We focus on seasonal ingredients, precise technique, and an
              atmosphere that invites you to slow down.
            </p>
          </div>
          <div className="border-border bg-brand-background relative aspect-[4/3] overflow-hidden rounded-xl border">
            <Image
              src="/images/interior.jpg"
              alt="Restaurant interior"
              fill
              className="object-cover"
              sizes="(max-width: 1024px) 100vw, 50vw"
            />
          </div>
        </div>
      </section>

      <section className="border-border bg-surface border-y">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="mb-10 flex items-end justify-between gap-4">
            <div>
              <p className="text-text-secondary text-sm font-medium">
                Featured
              </p>
              <h2 className="mt-1 text-2xl font-semibold tracking-tight">
                Signature Selections
              </h2>
            </div>
            <Link
              href="/menu"
              className="text-text-secondary hover:text-text-primary text-sm"
            >
              View full menu
            </Link>
          </div>
          <Suspense
            fallback={
              <div className="grid gap-6 md:grid-cols-3">
                <div className="text-text-secondary text-sm">
                  Loading featured selections…
                </div>
              </div>
            }
          >
            <FeaturedSelections />
          </Suspense>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-3">
          {[
            {
              title: "Seasonal",
              text: "Menus evolve with the market, keeping ingredients at their peak.",
            },
            {
              title: "Considered",
              text: "Every plate is composed with restraint and clarity.",
            },
            {
              title: "Welcoming",
              text: "A dining room designed for unhurried conversation.",
            },
          ].map((item) => (
            <div key={item.title} className="space-y-2">
              <h3 className="text-lg font-semibold tracking-tight">
                {item.title}
              </h3>
              <p className="text-text-secondary text-sm">{item.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-border bg-surface border-y">
        <div className="mx-auto max-w-7xl px-4 py-16 text-center sm:px-6 lg:px-8">
          <h2 className="text-3xl font-semibold tracking-tight">
            Reserve your table.
          </h2>
          <p className="text-text-secondary mx-auto mt-3 max-w-xl">
            Submit a reservation enquiry. This is a simulated request for a
            fictional demonstration restaurant.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Link href="/reservations">
              <Button size="lg">Request Reservation</Button>
            </Link>
            <Link href="/contact">
              <Button size="lg" variant="secondary">
                Contact Us
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-2">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">
              Visit OLIVÉRA
            </h2>
            <p className="text-text-secondary mt-3">
              124 Market Street (Fictional Demo Address)
              <br />
              Portland, OR 97205
            </p>
            <p className="text-text-secondary mt-3">(503) 555-0142 (Demo)</p>
            <p className="text-text-secondary">hello@olivera.demo</p>
          </div>
          <div>
            <h3 className="text-lg font-semibold tracking-tight">
              Opening Hours (Demo)
            </h3>
            <ul className="text-text-secondary mt-3 space-y-1">
              <li>Monday – Thursday: 11:00 AM – 9:00 PM</li>
              <li>Friday – Saturday: 11:00 AM – 10:00 PM</li>
              <li>Sunday: 12:00 PM – 8:00 PM</li>
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}

async function FeaturedSelections() {
  let featured: Awaited<ReturnType<typeof getMenuItems>> = [];
  try {
    featured = (await getMenuItems({ featuredOnly: true })).slice(0, 3);
  } catch {
    return (
      <div className="text-text-secondary text-sm">
        Featured selections are temporarily unavailable.
      </div>
    );
  }
  return (
    <div className="grid gap-6 md:grid-cols-3">
      {featured.map((dish) => (
        <Card key={dish.id}>
          <CardHeader>
            <div className="border-border bg-brand-background relative mb-4 aspect-[4/3] overflow-hidden rounded-md border">
              <Image
                src={dish.imageUrl ?? "/images/main.jpg"}
                alt={dish.name}
                fill
                className="object-cover"
                sizes="(max-width: 768px) 100vw, 33vw"
              />
            </div>
            <CardTitle>{dish.name}</CardTitle>
            <CardDescription>{dish.description}</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-text-primary text-sm font-medium">
              ${dish.price.toFixed(2)}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
