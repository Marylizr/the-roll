import { notFound } from "next/navigation";
import TableClient from "./TableClient";

export const metadata = { referrer:"no-referrer", robots: { index: false, follow: false } };

export function generateStaticParams() {
  return Array.from({ length: 12 }, (_, i) => ({ id: String(i + 1) }));
}

export default async function TablePage({ params }) {
  const { id } = await params;
  if (!/^(?:[1-9]|1[0-2])$/.test(id)) notFound();
  return <TableClient key={id} id={id} />;
}
