import type { Metadata } from "next";
import { NOT_FOUND, Oops } from "@/components/oops";

export const metadata: Metadata = { title: "Página não encontrada" };

export default function NotFound() {
  return <Oops {...NOT_FOUND} full />;
}
