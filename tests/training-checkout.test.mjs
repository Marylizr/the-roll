import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp, writeFile, rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {beginCheckout, syncCheckout} from "../lib/stripeTraining.js";
import {getSettlement} from "../lib/tableRules.js";

test("two phones can settle two halves once, including retries and a cancelled checkout", async t => {
  const dir = await mkdtemp(join(tmpdir(), "roll-checkout-"));
  t.after(() => rm(dir, {recursive:true, force:true}));
  await writeFile(join(dir, "stripe-training-key"), "#!/bin/sh\necho rk_test_fixture\n", {mode:0o700});
  const table = {status:"open", sessionId:"demo", orders:[{id:"round",items:[{qty:1,price:108}]}]};
  const room = {config:{training:true, stateFile:join(dir,"state"),origin:"http://localhost"},db:{revision:0,tables:{4:table}}};
  let session, created=0;
  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.ok(url.startsWith("https://api.stripe.com/v1/checkout/sessions"));
    if(url.endsWith("/expire")) session.status="expired";
    else if(options.method==="POST") {
      const body=options.body;
      session={id:"cs_test_"+(++created),livemode:false,status:"open",payment_status:"unpaid",currency:"usd",
        client_reference_id:body.get("client_reference_id"),amount_total:Number(body.get("line_items[0][price_data][unit_amount]")),
        url:"https://checkout.stripe.com/fixture"};
    }
    return Response.json(session);
  });
  const persist=()=>{};
  const start=(kind,owner)=>beginCheckout(room,"4","demo",{kind,people:2,keys:["share:1"],
    fingerprint:getSettlement(room.db.tables[4]).fingerprint},owner.repeat(48),persist);
  const poll=()=>syncCheckout(room,"4",persist);
  const responses=await Promise.all([start("equal","a"),start("equal","b")]);
  assert.deepEqual(responses.map(r=>r.status).sort(),[200,409]);
  assert.equal(created,1);
  assert.equal(session.amount_total,5832);
  Object.assign(session,{status:"complete",payment_status:"paid"});
  await Promise.all([poll(),poll()]);
  assert.equal(getSettlement(room.db.tables[4]).dueCents,5832);
  assert.equal((await start("equal","b")).status,409);
  await start("full","b");
  await Promise.all([poll(),syncCheckout(room,"4",persist,true)]);
  assert.equal(room.db.tables[4].checkout,null);
  assert.equal(getSettlement(room.db.tables[4]).dueCents,5832);
  assert.equal((await start("full","b")).status,200);
  assert.equal(session.amount_total,5832);
  Object.assign(session,{status:"complete",payment_status:"paid"});
  await Promise.all([poll(),poll()]);
  assert.equal(getSettlement(room.db.tables[4]).dueCents,0);
  assert.equal(room.db.tables[4].status,"paid");
  assert.deepEqual(room.db.tables[4].receipts.map(r=>r.stripeReference),["cs_test_1","cs_test_3"]);
});
