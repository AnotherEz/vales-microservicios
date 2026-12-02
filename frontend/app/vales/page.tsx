import { Suspense } from "react";
import { Listado } from "./Listado";

export const metadata = { title: "Vales" };

export default function Page() {
  return (
    <Suspense>
      <Listado />
    </Suspense>
  );
}
