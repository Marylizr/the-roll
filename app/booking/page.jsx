import BookingClient from "./BookingClient";

export const metadata = {
  title: "Reservation Demo",
  description: "Explore a simulated table reservation for The Roll. No real reservations or messages are sent.",
};

export default function BookingPage() {
  return <BookingClient />;
}
