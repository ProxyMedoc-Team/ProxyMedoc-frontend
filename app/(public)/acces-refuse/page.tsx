import type { Metadata } from "next";
import { AccessDeniedState } from "@/components/layout/AccessDeniedState";

export const metadata: Metadata = {
  title: "Accès refusé"
};

export default function AccessRefusePage() {
  return <AccessDeniedState />;
}
