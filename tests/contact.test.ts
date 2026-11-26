import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { createContactHandler } from "../src/lib/server/contact.ts";

const origin = new URL("https://falcon3x.test");
const data = (override = {}) => ({
  name: "Camille Laurent",
  email: "camille@example.test",
  company: "",
  phone: "+237 612345678",
  need: "retail",
  message: "Projet <img src=x> de gestion de stocks.",
  website: "",
  token: "valid",
  source: "/solutions/retail/",
  requestId: randomUUID(),
  ...override,
});
const request = (data: object, headers = {}, method = "POST") =>
  new Request(new URL("/api/contact", origin), {
    method,
    body: method === "POST" ? JSON.stringify(data) : undefined,
    headers: {
      "content-type": "application/json",
      origin: origin.origin,
      ...headers,
    },
  });
function fixture({ acknowledge = false, fail = false } = {}) {
  const mail: { replyTo?: string; text: string; html: string }[] = [];
  let verifies = 0;
  const handler = createContactHandler({
    origin,
    from: "sender@falcon3x.test",
    to: "office@falcon3x.test",
    acknowledge,
    async verify(token) {
      verifies++;
      return {
        success: token !== "bad",
        action: "contact",
        hostname: origin.hostname,
      };
    },
    async send(message) {
      mail.push(message);
      return !(fail || message.to === "camille@example.test");
    },
    now: () => Date.UTC(2026, 10, 26),
  });
  return { mail, handler, verifies: () => verifies };
}

test("valide la méthode, la taille, les champs, l’origine et le honeypot avant l’appel externe", async () => {
  const { handler, verifies } = fixture();
  const ip = "192.0.2.1";
  assert.equal((await handler(request(data(), {}, "GET"), ip)).status, 405);
  assert.equal(
    (await handler(request(data({ message: "v".repeat(22000) })), ip)).status,
    413,
  );
  assert.equal(
    (await handler(request(data({ email: "invalide" })), ip)).status,
    422,
  );
  assert.equal(
    (await handler(request(data(), { origin: "https://another.test" }), ip))
      .status,
    403,
  );
  assert.equal(
    (await handler(request(data({ website: "robot" })), ip)).status,
    422,
  );
  assert.equal(verifies(), 0);
});

test("vérifie Turnstile, échappe le HTML et déduplique une demande acceptée", async () => {
  const { handler, mail } = fixture();
  assert.equal(
    (await handler(request(data({ token: "bad" })), "ip")).status,
    422,
  );
  const submission = data({ company: undefined });
  const first = await handler(request(submission), "ip");
  assert.equal(first.status, 200);
  assert.equal((await first.json()).reference, submission.requestId);
  assert.equal((await handler(request(submission), "ip")).status, 200);
  assert.equal(mail.length, 1);
  assert.equal(mail[0].replyTo, submission.email);
  assert.match(mail[0].html, /&lt;img src=x&gt;/);
  assert.match(mail[0].text, /https:\/\/falcon3x\.test\/solutions\/retail\//);
});

test("limite par adresse et différencie refus de notification et refus d’accusé", async () => {
  const accepted = fixture({ acknowledge: true });
  assert.equal((await accepted.handler(request(data()), "ip")).status, 200);
  assert.equal(accepted.mail.length, 2);
  const failed = fixture({ fail: true });
  for (let i = 0; i < 5; i++)
    assert.equal((await failed.handler(request(data()), "ip")).status, 502);
  const blocked = await failed.handler(request(data()), "ip");
  assert.equal(blocked.status, 429);
  assert.ok(blocked.headers.has("Retry-After"));
});

test("une soumission concurrente au même identifiant entraîne un seul envoi", async () => {
  let release!: () => void;
  let started!: () => void;
  const sendStarted = new Promise<void>((resolve) => {
    started = resolve;
  });
  const sendPaused = new Promise<void>((resolve) => {
    release = resolve;
  });
  const handler = createContactHandler({
    origin,
    from: "from@falcon3x.test",
    to: "to@falcon3x.test",
    acknowledge: false,
    async verify() {
      return { success: true, action: "contact", hostname: origin.hostname };
    },
    async send() {
      started();
      await sendPaused;
      return true;
    },
    now: Date.now,
  });
  const submission = data();
  const first = handler(request(submission), "ip");
  await sendStarted;
  const duplicate = await handler(request(submission), "ip");
  assert.equal(duplicate.status, 409);
  release();
  assert.equal((await first).status, 200);
});
