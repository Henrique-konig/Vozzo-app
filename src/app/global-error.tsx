"use client";
import "./globals.css";
import { ErrorScreen } from "@/components/error-screen";

/** Replaces the root layout when it fails, so it brings its own html/body. */
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-full bg-bg text-fg">
        <title>Algo deu errado · Vozzo</title>
        <ErrorScreen error={error} retry={retry} full />
      </body>
    </html>
  );
}
