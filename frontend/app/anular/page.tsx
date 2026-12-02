import { Suspense } from "react";
import { Anular } from "./Anular";

export const metadata = { title: "Anular" };

export default function Page() {
  return (
    <Suspense>
      <Anular />
    </Suspense>
  );
}
