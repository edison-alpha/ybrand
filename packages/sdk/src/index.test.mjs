import assert from "node:assert/strict";
import { createServer } from "node:http";
import test from "node:test";
import { ApiError, createClient } from "./index.ts";

/** A small API that answers every request the same way and remembers what it was asked. */
async function api(status, body, run) {
  const asked = [];
  const server = createServer(async (req, res) => {
    let text = "";
    for await (const part of req) text += part;
    asked.push({
      method: req.method,
      url: req.url,
      auth: req.headers.authorization,
      body: text && JSON.parse(text),
    });
    res.writeHead(status, { "content-type": "application/json" }).end(body);
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  try {
    await run(createClient({ baseUrl: `http://127.0.0.1:${server.address().port}` }), asked);
  } finally {
    server.closeAllConnections();
    await new Promise((done) => server.close(done));
  }
}

test("a request goes to the right place with the sign-in", () =>
  api(200, `{"transaction":"t","requestId":"r","ticket":"k"}`, async (client, asked) => {
    const order = { from: "usdc", to: "apple", usd: 5, wallet: "w" };
    assert.deepEqual(await client.order(order, "jwt"), { transaction: "t", requestId: "r", ticket: "k" });
    await client.search("a&b");
    await client.brand("../x");
    assert.deepEqual(asked, [
      { method: "POST", url: "/v1/orders", auth: "Bearer jwt", body: order },
      { method: "GET", url: "/v1/search?q=a%26b", auth: undefined, body: "" },
      { method: "GET", url: "/v1/brands/..%2Fx", auth: undefined, body: "" },
    ]);
  }));

test("the API's own words reach the person", () =>
  api(402, `{"error":"You don't have enough USDC yet."}`, (client) =>
    assert.rejects(client.order({}, null), (e) => {
      assert.ok(e instanceof ApiError);
      assert.equal(e.status, 402);
      assert.equal(e.message, "You don't have enough USDC yet.");
      return true;
    }),
  ));

test("a page that is not JSON gives a plain sentence", () =>
  api(502, "<html>Bad gateway</html>", (client) =>
    assert.rejects(client.markets(), { status: 502, message: "Something went wrong. Try again." }),
  ));

test("without an answer a send is not called failed", async () => {
  const client = createClient({ baseUrl: "http://127.0.0.1:1" });
  await assert.rejects(client.markets(), { status: 0, message: /offline/ });
  await assert.rejects(client.submit({}, null), { status: 0, message: /Check your wallet/ });
});
