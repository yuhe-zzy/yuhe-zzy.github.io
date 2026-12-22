import { DurableObject } from "cloudflare:workers";
import { handle, reserve } from "./assistant.mjs";

export class DailyQuota extends DurableObject {
  take(visitor) {
    // One synchronous read/modify/write on one object for the entire site.
    const storage = this.ctx.storage.kv;
    const today = new Date().toISOString().slice(0, 10);
    const next = reserve(storage.get("usage"), today, visitor, this.env);
    if (!next) return false;
    storage.put("usage", next);
    return true;
  }
}

export default { fetch: handle };
