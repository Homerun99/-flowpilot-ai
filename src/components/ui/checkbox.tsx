"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { CheckIcon } from "lucide-react";

function Checkbox({
  className,
  checked,
  onChange,
  ...props
}: {
  className?: string;
  checked?: boolean;
  onChange?: (checked: boolean) => void;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "type" | "checked" | "onChange">) {
  return (
    <label
      className={cn(
        "flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border border-gray-300 bg-white transition-colors cursor-pointer",
        checked && "border-blue-600 bg-blue-600",
        className
      )}
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange?.(e.target.checked)}
        className="sr-only"
        {...props}
      />
      {checked && <CheckIcon className="h-3 w-3 text-white" />}
    </label>
  );
}

export { Checkbox };