import { client } from "@repo/prisma/client";

// Do not materialize user records in static build artifacts.
export const dynamic = "force-dynamic";

export default async function Home() {
  const user = await client.user.findFirst({ select: { username: true } });

  return (
    <div className="flex flex-col items-center justify-center h-screen">
      name:
      <div>{user?.username}</div>
    </div>
  );
}
