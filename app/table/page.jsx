import {readFileSync} from "node:fs";
import TableHubClient from "./TableHubClient";

export const metadata = { title:"Dine-in Demo", robots:{index:false,follow:true},referrer:"no-referrer" };
export default async function TableHub({searchParams}) {
  const {room}=await searchParams;
  let shared=null;
  if(room&&process.env.ROLL_LOCAL_ROOM){
    const config=JSON.parse(readFileSync(process.env.ROLL_LOCAL_ROOM,"utf8"));
    if(room===config.staff)shared={links:config.links,qrs:config.qrs,staff:config.staff};
  }
  return <TableHubClient shared={shared}/>;
}
