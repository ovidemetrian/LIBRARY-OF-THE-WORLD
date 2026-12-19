#!/usr/bin/env python3
"""GGI seal for The Library of the World (GGI Standard R8.1 / R9.2: hash-chained record).

Each card is reduced to its facts, hashed with SHA-256, and all card hashes of a shelf are
joined into one Merkle root. Every seal is one entry in ggi/ledger.json, chained to the
previous entry by its hash, so any later change to a card, or to the record itself, shows.

Run after a card is checked or corrected:  python3 tools/seal.py shelves/romanians.json
The app repeats the same calculation in the browser and shows the result on every card.
"""
import hashlib, json, sys, datetime, os

def h(s): return hashlib.sha256(s.encode("utf-8")).hexdigest()

def card_facts(it):
    # the facts a student reads, in a fixed order: change any of them and the hash changes
    return json.dumps([it.get("name",""), it.get("lived",""), it.get("born",""), it.get("line",""),
                       it.get("note",""), it.get("wiki",""), it.get("checked","")], ensure_ascii=False, separators=(",",":"))

def merkle(leaves):
    level = list(leaves) or [h("")]
    while len(level) > 1:
        if len(level) % 2: level.append(level[-1])
        level = [h(level[i] + level[i+1]) for i in range(0, len(level), 2)]
    return level[0]

def entry_hash(e):
    return h("|".join([str(e["index"]), e["date"], e["shelf"], e["root"], e["prev"]]))

def main(shelf_path, ledger_path="ggi/ledger.json", date=None):
    shelf = json.load(open(shelf_path, encoding="utf-8"))
    cards = {it["id"]: h(card_facts(it)) for it in shelf["items"]}
    root = merkle([cards[it["id"]] for it in shelf["items"]])
    ledger = json.load(open(ledger_path, encoding="utf-8")) if os.path.exists(ledger_path) else {
        "standard": "GGI", "version": "1.0", "spec": "https://10lawsofai.com",
        "about": "Hash-chained record of every verification of the Library's shelves. Each entry seals one shelf: the SHA-256 of every card's facts, their Merkle root, and the hash of the previous entry.",
        "card_facts": "SHA-256 of the JSON array [name, lived, born, line, note, wiki, checked]",
        "entry_hash": "SHA-256 of index|date|shelf|root|prev", "seals": []}
    seals = ledger["seals"]
    last = seals[-1] if seals else None
    if last and last["shelf"] == shelf["id"] and last["root"] == root:
        print("Nothing changed since seal #%d; no new seal." % last["index"]); return
    e = {"index": len(seals), "date": date or datetime.date.today().isoformat(), "shelf": shelf["id"],
         "checked_by": shelf.get("curator", ""), "method": shelf.get("method", ""),
         "root": root, "prev": last["hash"] if last else "0" * 64, "cards": cards}
    e["hash"] = entry_hash(e)
    seals.append(e)
    os.makedirs(os.path.dirname(ledger_path), exist_ok=True)
    json.dump(ledger, open(ledger_path, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("Sealed #%d  root %s  hash %s" % (e["index"], root[:16], e["hash"][:16]))

if __name__ == "__main__":
    main(sys.argv[1], *(sys.argv[2:3] or []))
