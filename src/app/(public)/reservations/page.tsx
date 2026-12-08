import { PageHeader } from "@/components/layout/page-header";
import { ReservationForm } from "@/components/forms/reservation-form";

export const metadata = {
  title: "Reservations — OLIVÉRA",
  description:
    "Submit a reservation enquiry for the fictional OLIVÉRA demonstration restaurant.",
};

export default function ReservationsPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 lg:px-8">
      <PageHeader
        title="Reservation Enquiry"
        description="Request a table. This is a simulated request for a fictional demonstration restaurant."
      />
      <div className="mt-8">
        <ReservationForm />
      </div>
    </div>
  );
}
