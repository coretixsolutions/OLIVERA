import * as React from "react";
import { cn } from "@/lib/utils";

export function Spinner({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      role="status"
      aria-label="Loading"
      className={cn(
        "border-border border-t-interactive h-5 w-5 animate-spin rounded-full border-2",
        className,
      )}
      {...props}
    />
  );
}
