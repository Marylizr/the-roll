import OrderClient from "./OrderClient";

export const metadata = {
  title: "Order Online Demo",
  description: "Explore sample sushi and beverages, add items to a demo cart and try a simulated checkout.",
};

export default function OrderPage() {
  return <OrderClient />;
}
