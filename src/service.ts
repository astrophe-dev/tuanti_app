export type Shift = {
  name: string;
  guide: string;
  vocab: number[];
  menu: number[];
  orders: number[][];
  hot?: number[];
  cash?: boolean;
};
// Orders are item lists, not fabricated Mandarin sentences. Quantities are repeated IDs.
export const shifts: Shift[] = [
  {
    name: "First pour",
    guide:
      "Read the ticket, tap the drink to put it on your tray, then tap the customer to serve. Tap an item on the tray to remove it.",
    vocab: [17, 192, 77],
    menu: [17, 192],
    orders: [[17], [192], [17, 192]],
  },
  {
    name: "Two seats",
    guide:
      "Two tickets can be open at once. Pick the faster one or help the guest with less patience. Late orders still count.",
    vocab: [8, 21, 252],
    menu: [17, 192, 8],
    orders: [[8, 17], [192], [8, 192]],
  },
  {
    name: "Steam rising",
    guide:
      "Tap a hot dish to start cooking. Tap again when the ring fills. Prepare a drink while you wait. Miss the window? Reheat for free.",
    vocab: [90, 299, 300],
    menu: [90, 8, 17, 192],
    hot: [90, 8],
    orders: [[90, 17], [8], [90, 8]],
  },
  {
    name: "Double or nothing",
    guide:
      "×2 means two portions on one tray. Two pans can run at once. Cook in parallel to keep your streak.",
    vocab: [111, 84, 60],
    menu: [84, 90, 17, 192],
    hot: [84, 90],
    orders: [
      [84, 84],
      [17, 90],
      [192, 84],
    ],
  },
  {
    name: "Lunch rush",
    guide:
      "Choose between plain rice and a dish. Keep a hot item ready for the next guest. A clean delivery builds your multiplier.",
    vocab: [125, 50, 16, 72],
    menu: [125, 16, 84, 17],
    hot: [125, 16, 84],
    orders: [
      [125, 16],
      [84, 17],
      [16, 125, 84],
    ],
  },
  {
    name: "The counter",
    guide:
      "New shelves: bread, milk and cups. A cup is its own item. Match everything on one ticket before serving.",
    vocab: [126, 151, 9],
    menu: [126, 151, 9, 17],
    orders: [
      [151, 9],
      [126, 17],
      [9, 126, 151],
    ],
  },
  {
    name: "Half measures",
    guide:
      "Tap Half before plating the marked portion. The setting resets after one item. A full portion won’t do.",
    vocab: [7, 255, 159, 193],
    menu: [159, 126, 151, 17],
    orders: [
      [-159, 151],
      [-126, 17],
      [159, -126],
    ],
  },
  {
    name: "The noodle bar",
    guide:
      "Noodles go straight from the stove to the restaurant counter. Watch out for half portions on the same ticket.",
    vocab: [127, 51, 39],
    menu: [127, 90, 192, 17],
    hot: [127, 90],
    orders: [[127, 17], [-127], [90, 192, 127]],
  },
  {
    name: "Market lane",
    guide:
      "You’re running a shop too. Watch the goods on each ticket: pantry items need no stove.",
    vocab: [19, 174, 40, 116],
    menu: [126, 159, 151, 8],
    orders: [
      [159, 126],
      [151, 151],
      [8, 159, 151],
    ],
  },
  {
    name: "The book stall",
    guide:
      "Books and clothing have their own counters. Read the new words, then pack the right items for each guest.",
    vocab: [191, 10, 89, 259],
    menu: [190, 259, 192, 17],
    orders: [
      [190, 190],
      [259, 17],
      [190, 259],
    ],
  },
  {
    name: "Night sale",
    guide:
      "The till is open. After delivery, give exact change using the coin keys. The till is fictional; it never spends your studio coins.",
    vocab: [23, 117, 164, 268],
    menu: [259, 190, 159, 17],
    orders: [[259], [190, 17], [159, 259]],
    cash: true,
  },
  {
    name: "Closing prices",
    guide:
      "The same basket can cost more or less. Read each bill, not the last one. Use Undo if your change is off.",
    vocab: [65, 157, 105, 112],
    menu: [125, 127, 151, 17],
    hot: [125, 127],
    orders: [
      [125, 151],
      [127, 17],
      [125, -127],
    ],
    cash: true,
  },
  {
    name: "Last train",
    guide:
      "One last rush. Big notes, short tempers. Cook, portion and cash out. The last guest still deserves a good dinner.",
    vocab: [6, 162],
    menu: [90, 8, 127, 17, 192, 159],
    hot: [8, 90, 127],
    orders: [
      [90, 8, 17],
      [-159, 192],
      [127, 90, 17],
    ],
    cash: true,
  },
];
export const tickets = shifts.flatMap((s, shift) =>
  s.orders.map((items, seat) => ({ items, shift, seat })),
);
export const basket = (items: number[]) =>
  [...items].sort((a, b) => a - b).join(",");
export function bill(id: number) {
  const paid =
    id === tickets.length - 1 ? 1000 : id >= tickets.length - 3 ? 100 : 20;
  const change = [5, 7, 9, 3, 0, 6, 15, 20, 50][id - 30] ?? 0;
  return { paid, price: paid - change, change };
}
export const serviceAnswer = (id: number, items: number[], cash: number) =>
  id + ":" + basket(items) + ":" + cash;
export function ticketKey(id: number) {
  const t = tickets[id];
  return t ? serviceAnswer(id, t.items, bill(id).change) : undefined;
}
export function serviceProgress(
  events: readonly { kind: string; turn?: number }[],
) {
  const turns = new Set(
    events.filter((e) => e.kind === "service").map((e) => e.turn!),
  );
  let next = 1;
  while (turns.has(next)) next++;
  const run = Math.floor((next - 1) / tickets.length);
  const base = run * tickets.length;
  const shift = tickets[(next - 1) % tickets.length].shift;
  const remaining = tickets.flatMap((t, i) =>
    t.shift === shift && !turns.has(base + i + 1) ? [i] : [],
  );
  return { run, base, shift, remaining, served: turns.size - base };
}
