import ServiceMenuClient from "./ServiceMenuClient";

export const metadata = { title: "Menu availability", robots: { index: false, follow: false } };

export default function ServiceMenuPage() {
  return <ServiceMenuClient />;
}
