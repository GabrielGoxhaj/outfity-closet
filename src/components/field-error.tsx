import type { ReactNode } from "react";
import { CircleAlert } from "lucide-react";

export function FieldError({ id, children }: { id?: string | undefined; children: ReactNode }) {
  return (
    <span className="field-error" id={id}>
      <CircleAlert size={14} aria-hidden />
      {children}
    </span>
  );
}
