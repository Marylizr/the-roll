import "./globals.css";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import CustomCursor from "@/components/CustomCursor";
import ScrollMotion from "@/components/ScrollMotion";
import {LocaleProvider} from "@/lib/i18n";

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0a0a0a",
};

export const metadata = {
  title: {
    default: "The Roll — Modern Japanese Cuisine",
    template: "%s | The Roll",
  },
  description:
    "Interactive restaurant website concept by PixelTrend Studio. Explore a sample sushi menu, simulated checkout and table reservations. No real orders or bookings.",
  keywords: ["sushi", "japanese cuisine", "fusion", "westbury", "The Roll", "sashimi"],
  openGraph: {
    title: "The Roll — Modern Japanese Cuisine",
    description:
      "Explore an interactive restaurant concept: handcrafted rolls, sample ordering and simulated table reservations.",
    url: "https://the-roll.netlify.app",
    siteName: "The Roll",
    images: [
      {
        url: "https://res.cloudinary.com/da6il8qmv/image/upload/f_auto,q_auto,w_1200/v1760380887/banner_ohqx3y.svg",
        width: 1200,
        height: 630,
        alt: "The Roll — Modern Japanese Cuisine",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  icons: {
    icon: "/favicon.png",
  },
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body>
        <LocaleProvider>
        <CustomCursor />
        <ScrollMotion />
        <Header />
        <main>{children}</main>
        <Footer />
        </LocaleProvider>
      </body>
    </html>
  );
}
