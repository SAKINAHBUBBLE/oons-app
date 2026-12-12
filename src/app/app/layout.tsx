import type { ReactNode } from "react";
import { IdleHomeRedirect } from "@/components/app/IdleHomeRedirect";

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <IdleHomeRedirect />
      {children}
    </>
  );
}
