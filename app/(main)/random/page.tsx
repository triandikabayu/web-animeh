import { redirect } from "next/navigation";
import { getPopularAnime } from "@/lib/anilist";

export const revalidate = 0;

export default async function RandomPage() {
  // Pick a random well-known anime from top 100 popular
  const batch = Math.floor(Math.random() * 5) + 1;
  const anime = await getPopularAnime(batch, 20);
  if (anime.length === 0) redirect("/");

  const pick = anime[Math.floor(Math.random() * anime.length)];
  redirect(`/anime/${pick.id}`);
}
