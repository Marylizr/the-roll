import ServiceClient from "./ServiceClient";

export const metadata = { referrer:"no-referrer",
  title: "Kitchen & Till Demo",
  description: "An interactive, browser-only example of kitchen tickets and tableside checkout.",
  robots: { index: false, follow: false },
};

export default function ServicePage() {
  return <ServiceClient />;
}
