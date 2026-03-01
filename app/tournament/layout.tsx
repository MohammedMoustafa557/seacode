import { ReactNode } from "react";

export default function TournamentLayout({ children }: { children: ReactNode }) {
  // if (process.env.NEXT_PUBLIC_ENABLE_TOURNAMENTS !== "true") {
  //   return null;
  // }

  return <>{children}</>;
}