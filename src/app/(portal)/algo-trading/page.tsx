import { redirect } from "next/navigation";

export default function AlgoTradingRedirect() {
  redirect("/calculator?tab=value-algo");
}
