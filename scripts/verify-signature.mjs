import { createHash, verify } from "node:crypto";
import { readFileSync } from "node:fs";

// Minisign ED : Ed25519 sur le condensat BLAKE2b-512, puis sur la signature et son commentaire.
export function verifyInstaller(file, signature, publicKey) {
  const decode = (value) =>
    Buffer.from(value, "base64").toString().split(/\r?\n/);
  const [, encoded, comment, global] = decode(signature);
  const packet = Buffer.from(encoded, "base64");
  const key = Buffer.from(decode(publicKey)[1], "base64");
  const publicDer = {
    format: "der",
    type: "spki",
    key: Buffer.concat([
      Buffer.from("302a300506032b6570032100", "hex"),
      key.subarray(10),
    ]),
  };
  const raw = packet.subarray(10);
  const prefix = "trusted comment: ";
  if (
    packet.length !== 74 ||
    packet.subarray(0, 2).toString() !== "ED" ||
    !key.subarray(2, 10).equals(packet.subarray(2, 10)) ||
    !comment.startsWith(prefix) ||
    !verify(
      null,
      createHash("blake2b512").update(readFileSync(file)).digest(),
      publicDer,
      raw,
    ) ||
    !verify(
      null,
      Buffer.concat([raw, Buffer.from(comment.slice(prefix.length))]),
      publicDer,
      Buffer.from(global, "base64"),
    )
  )
    throw Error("Signature Tauri invalide");
}
