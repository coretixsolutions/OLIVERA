import Link from "next/link";

export default function CustomerLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="border-border mb-6 flex items-center justify-between border-b pb-4">
        <h1 className="text-xl font-semibold tracking-tight">
          OLIVÉRA Account
        </h1>
        <nav className="text-text-secondary flex gap-4 text-sm">
          <Link href="/account" className="hover:text-text-primary">
            Profile
          </Link>
          <Link href="/orders" className="hover:text-text-primary">
            Orders
          </Link>
        </nav>
      </div>
      {children}
    </div>
  );
}
