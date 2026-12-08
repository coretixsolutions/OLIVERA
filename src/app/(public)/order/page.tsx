import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";

export default function OrderPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <PageHeader
        title="Order Online"
        description="Browse the menu and build your order."
      />
      <div className="mt-8 text-center">
        <Link href="/menu">
          <Button>Browse menu</Button>
        </Link>
      </div>
    </div>
  );
}
