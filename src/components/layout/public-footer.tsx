"use client";

import Link from "next/link";

export function PublicFooter() {
  return (
    <footer className="border-border bg-surface border-t">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-3 lg:px-8">
        <div>
          <p className="text-lg font-semibold tracking-[0.12em]">OLIVÉRA</p>
          <p className="text-text-secondary mt-2 text-sm">
            A Taste of Something Beautiful.
          </p>
        </div>
        <div>
          <p className="text-text-primary text-sm font-medium">Visit</p>
          <p className="text-text-secondary mt-2 text-sm">
            124 Market Street, Portland, OR 97205
          </p>
          <p className="text-text-secondary text-sm">
            Mon–Sun: 11:00 AM – 10:00 PM
          </p>
        </div>
        <div>
          <p className="text-text-primary text-sm font-medium">Explore</p>
          <div className="text-text-secondary mt-2 flex flex-col gap-1 text-sm">
            <Link href="/menu" className="hover:text-text-primary">
              Menu
            </Link>
            <Link href="/reservations" className="hover:text-text-primary">
              Reservations
            </Link>
            <Link href="/contact" className="hover:text-text-primary">
              Contact
            </Link>
          </div>
        </div>
      </div>
      <div className="border-border text-text-muted border-t py-4 text-center text-xs">
        © {new Date().getFullYear()} OLIVÉRA. Portfolio demonstration.
      </div>
    </footer>
  );
}
