import CartClient from "./CartClient";

export const metadata = {
  title: "Cart and Checkout Demo",
  description: "Review a sample order and try a simulated checkout. No real payment or order is processed.",
};

export default function CartPage() {
  return <CartClient />;
}
