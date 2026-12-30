"use client";

import { Icon } from "@/components/ui";

export function PrintButton() {
  return (
    <button className="btn btn-secondary btn-sm" onClick={() => window.print()}>
      <Icon name="eye" size={14} />
      Print / Save as PDF
    </button>
  );
}
