import * as React from "react";
import { cn } from "@/lib/utils";

export interface EmptyStateProps extends React.HTMLAttributes<HTMLDivElement> {
  title: string;
  description?: string;
}

export function EmptyState({
  title,
  description,
  className,
  ...props
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        "border-border flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-10 text-center",
        className,
      )}
      {...props}
    >
      <h3 className="text-text-primary text-base font-semibold">{title}</h3>
      {description ? (
        <p className="text-text-secondary text-sm">{description}</p>
      ) : null}
    </div>
  );
}
