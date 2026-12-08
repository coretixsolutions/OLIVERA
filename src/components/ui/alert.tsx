import * as React from "react";
import { cn } from "@/lib/utils";

export function Alert({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      role="alert"
      className={cn(
        "border-border bg-surface rounded-md border p-4 text-sm",
        className,
      )}
      {...props}
    />
  );
}
