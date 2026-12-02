import CommunitiesClient from "./CommunitiesClient";
import { getCachedCommunityData } from "@/lib/supabase/communities";

export const revalidate = 60;

export default async function CommunitiesPage() {
  const data = await getCachedCommunityData();

  return (
    <CommunitiesClient
      initialCategories={data.categories}
      channel={{
        name: data.settings.updatesChannelName,
        description: data.settings.updatesChannelDescription,
        link: data.settings.updatesChannelLink,
      }}
    />
  );
}
