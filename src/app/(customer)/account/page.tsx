import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/ui/empty-state";

export default function AccountPage() {
  return (
    <>
      <PageHeader title="Account" description="Customer profile (demo)." />
      <div className="mt-8">
        <EmptyState
          title="Demo account"
          description="Customer profiles are not persisted in this demo. Track your orders via the confirmation link or order history."
        />
        <div className="mt-4 text-center">
          <Link
            href="/menu"
            className="text-text-primary text-sm font-medium underline-offset-4 hover:underline"
          >
            Browse menu
          </Link>
        </div>
      </div>
    </>
  );
}
