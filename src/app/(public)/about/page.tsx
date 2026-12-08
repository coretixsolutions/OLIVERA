import Image from "next/image";
import { PageHeader } from "@/components/layout/page-header";

export const metadata = {
  title: "About — OLIVÉRA",
  description:
    "The story and philosophy behind OLIVÉRA, a fictional demonstration restaurant.",
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <PageHeader
        title="Our Story"
        description="A fictional demonstration restaurant built on restraint and craft."
      />
      <div className="mt-10 grid gap-10 lg:grid-cols-2 lg:items-center">
        <div className="text-text-secondary space-y-4">
          <p>
            OLIVÉRA is a modern restaurant concept created as a portfolio
            demonstration. The name evokes warmth, simplicity, and a connection
            to honest ingredients — expressed through a monochromatic, editorial
            identity.
          </p>
          <p>
            Our philosophy is simple: let the food speak. We believe in seasonal
            produce, careful technique, and an atmosphere that feels calm and
            considered. Every plate is an exercise in restraint — enough to be
            memorable, never more than necessary.
          </p>
          <p>
            This story, menu, and location are entirely fictional. No real
            awards, press coverage, or customer testimonials are represented
            here.
          </p>
        </div>
        <div className="border-border bg-brand-background relative aspect-[4/3] overflow-hidden rounded-xl border">
          <Image
            src="/images/interior.jpg"
            alt="Restaurant interior atmosphere"
            fill
            className="object-cover"
            sizes="(max-width: 1024px) 100vw, 50vw"
          />
        </div>
      </div>
      <div className="mt-16 grid gap-8 md:grid-cols-3">
        {[
          {
            title: "Seasonal Ingredients",
            text: "We source with the season in mind, selecting ingredients at their natural peak.",
          },
          {
            title: "Thoughtful Technique",
            text: "Precision in the kitchen, simplicity on the plate — craft without spectacle.",
          },
          {
            title: "Calm Hospitality",
            text: "A dining room designed for presence, conversation, and unhurried enjoyment.",
          },
        ].map((v) => (
          <div key={v.title} className="border-border border-t pt-6">
            <h3 className="text-text-primary text-lg font-semibold tracking-tight">
              {v.title}
            </h3>
            <p className="text-text-secondary mt-2 text-sm">{v.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
