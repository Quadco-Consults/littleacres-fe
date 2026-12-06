"use client";

import { Toaster as Sonner } from "sonner";

/** App-wide toast host. Trigger with `import { toast } from "sonner"`. */
export function Toaster() {
  return (
    <Sonner
      position="top-center"
      richColors
      closeButton
      duration={4000}
      toastOptions={{
        classNames: {
          toast: "font-sans rounded-xl! shadow-lg!",
        },
      }}
    />
  );
}
