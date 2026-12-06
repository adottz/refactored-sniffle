import { db } from "@/lib/server/db";
export default async function Page() {
  const count = await db.franchise.count();
  return <main className="p-8 text-2xl font-bold">Franchises: {count}</main>;
}
