import { MongoClient } from "mongodb";
import { createHmac } from "node:crypto";
import { TABLE_IDS } from "./tableIds";

let connection;
export function cloudConfig() {
  const seed = process.env.ROLL_ROOM_SECRET;
  if (!seed) return null;
  const token = scope => createHmac("sha256", seed).update(scope).digest("base64url");
  const origin = "https://the-roll.netlify.app";
  const tables = Object.fromEntries(TABLE_IDS.map(id => [id, token("table:"+id)]));
  const links = Object.fromEntries(TABLE_IDS.map(id => [id, origin+"/table/"+id+"?room="+tables[id]]));
  return {cloud:true,training:true,origin,tables,links,staff:token("staff")};
}
export async function collection(name) {
  if (!connection) {
    const client = new MongoClient(process.env.ROLL_MONGO_URI,{maxPoolSize:4,serverSelectionTimeoutMS:5000});
    connection=client.connect().catch(error=>{connection=null;throw error;});
  }
  return (await connection).db("the_roll_training").collection(name);
}
export async function loadRoom(config,scope) {
  const coll=await collection("rooms");
  const saved=await coll.findOne({_id:"training"});
  return {config,scope,version:saved?.revision??0,db:{revision:saved?.revision??0,tables:saved?.tables??{},soldOut:new Set(saved?.soldOut),seen:new Map(saved?.seen)}};
}
export async function saveRoom(room) {
  const coll=await collection("rooms");
  const {db,version}=room;
  const value={revision:db.revision,tables:db.tables,seen:[...db.seen],soldOut:[...db.soldOut]};
  const result=await coll.updateOne({_id:"training",revision:version},{$set:value},{upsert:version===0});
  if (!result.matchedCount && !result.upsertedCount)throw Error("Concurrent table change");
  room.version=db.revision;
}
