import FloorClient from "./FloorClient";

export const metadata = {
 title: "Dining Room",
 description:"Browser-only concept of the dining room floor and reservation assignments.",
 robots:{index:false,follow:false},
};
export default function FloorPage(){return <FloorClient/>;}
