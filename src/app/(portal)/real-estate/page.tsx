import { redirect } from "next/navigation";

export default function RealEstateRedirect() {
  redirect("/calculator?tab=real-estate");
}
