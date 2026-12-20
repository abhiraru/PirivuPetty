/**
 * Where each detail goes on the committee's printed receipt form (public/receipt-form.jpg, 1600 x 1114 pixels).
 * All numbers are pixels of that picture. The PDF and the web page both read this, so they always agree.
 * `y` is the text baseline, so the writing sits on the dotted line.
 */
export const FORM = {
  src: "/receipt-form.jpg",
  w: 1600,
  h: 1114,
  number: { x: 352, y: 488, size: 40 },
  date: { x: 1262, y: 488, max: 225, size: 38 },
  from: { x: 730, y: 572, max: 755, size: 42 },
  address: { x: 292, y: 636, max: 1195, size: 38 },
  words: { x: 592, y: 697, max: 895, size: 38 },
  reference: { x: 292, y: 760, max: 640, size: 34 },
  remarks: { x: 1048, y: 823, max: 440, size: 32 },
  amount: { x: 402, y: 972, max: 280, size: 62 },
  /** Centre of each tick box, and the half-size of the tick. */
  tick: { CASH: { x: 1015, y: 747 }, CHEQUE: { x: 1160, y: 747 }, ONLINE: { x: 1344, y: 747 }, half: 13 },
  /** Written upwards after the printed "Donation :-" label on the red side panel. */
  donation: { x: 128, y: 790, max: 640, size: 38 },
} as const;
