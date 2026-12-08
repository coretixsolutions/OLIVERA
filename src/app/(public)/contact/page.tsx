import { PageHeader } from "@/components/layout/page-header";
import { ContactForm } from "@/components/forms/contact-form";

export const metadata = {
  title: "Contact — OLIVÉRA",
  description: "Contact the fictional OLIVÉRA demonstration restaurant.",
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <PageHeader
        title="Contact"
        description="Get in touch with OLIVÉRA (fictional demonstration contact)."
      />
      <div className="mt-8 grid gap-10 md:grid-cols-2">
        <div className="text-text-secondary space-y-2">
          <p className="text-text-primary font-medium">OLIVÉRA (Demo)</p>
          <p>124 Market Street (Fictional Demo Address)</p>
          <p>Portland, OR 97205</p>
          <p>(503) 555-0142 (Demo)</p>
          <p>hello@olivera.demo</p>
          <p className="text-text-muted mt-4 text-xs">
            This is a fictional demonstration restaurant. No real business
            operates at this address.
          </p>
        </div>
        <ContactForm />
      </div>
    </div>
  );
}
