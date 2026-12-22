export const FLOOR_KEY="the-roll:floor-demo:v1";
export const BOOKING_KEY="theRoll_demo_booking_v1";

export function bookingFingerprint(booking){
 return booking?.status==="confirmed"&&/^DEMO-[A-Z0-9]{6}$/.test(booking.reference)&&/^\d{4}-\d{2}-\d{2}$/.test(booking.date)&&Number.isInteger(booking.time)&&Number.isInteger(booking.party)&&booking.party>=1&&booking.party<=8
  ? [booking.reference,booking.date,booking.time,booking.party].join("|"):null;
}

// The walk-in path and the floor use the same local assignment guard.
export function getActiveReservationForTable(id){
 try {
  const assignment=JSON.parse(window.localStorage.getItem(FLOOR_KEY))?.assignment;
  if(assignment?.id!==String(id)||assignment.sessionId)return null;
  const booking=JSON.parse(window.localStorage.getItem(BOOKING_KEY));
  const signature=bookingFingerprint(booking);
  return signature&&assignment.signature===signature?{signature,guestCount:booking.party}:null;
 }catch{return null;}
}
