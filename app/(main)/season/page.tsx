import { redirect } from "next/navigation";
import { getCurrentSeason } from "@/lib/anilist";

export default function SeasonRedirect() {
  const { season, year } = getCurrentSeason();
  redirect(`/season/${year}/${season.toLowerCase()}`);
}
