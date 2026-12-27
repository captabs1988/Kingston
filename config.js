// Shared settings for the toilet report page, the checklist app and the dashboard.
// TOILET_URL = the /exec link of the separate "TK Toilet Reports" Apps Script (see toilet-setup.html).
// It only accepts toilet reports, so it is safe to have it in this public file.
window.TK = {
  TOILET_URL: "https://script.google.com/macros/s/AKfycbzfgDsnDtvAMBCmUAaI-6ir62LpnhfW3ThCBEbY4j9M42KAKOePjQHrKdCaygVP00UG/exec",

  // The code after # in each QR link. Customers only ever see the area (Ladies, Gents, Accessible).
  // Staff see the exact spot (name) in the checklist alert, the email, the Sheet and the dashboard.
  // Left and right are as you face the cubicles from the door.
  TOILETS: {
    l1: { name: "Ladies left cubicle",  area: "Ladies",     type: "cubicle", poster: "L1" },
    l2: { name: "Ladies right cubicle", area: "Ladies",     type: "cubicle", poster: "L2" },
    lm: { name: "Ladies mirror",        area: "Ladies",     type: "sinks",   poster: "LM" },
    g1: { name: "Gents left cubicle",   area: "Gents",      type: "cubicle", poster: "G1" },
    g2: { name: "Gents right cubicle",  area: "Gents",      type: "cubicle", poster: "G2" },
    gm: { name: "Gents mirror",         area: "Gents",      type: "sinks",   poster: "GM" },
    a:  { name: "Accessible",           area: "Accessible", type: "both",    poster: "A"  },
    // the first 3 QR codes (Dec 2026) keep working
    ladies:     { name: "Ladies",     area: "Ladies",     type: "both", old: true },
    gents:      { name: "Gents",      area: "Gents",      type: "both", old: true },
    accessible: { name: "Accessible", area: "Accessible", type: "both", old: true }
  },

  // What customers can tick, by type of spot
  ISSUES: {
    cubicle: ["No toilet paper", "Blocked toilet", "Dirty seat or floor", "Bad smell", "Bin full", "Wet floor", "Lock broken", "Something broken"],
    sinks:   ["No soap", "No hand towels", "Dirty sink or mirror", "Wet floor", "Bin full", "Something broken"],
    both:    ["No toilet paper", "No soap", "No hand towels", "Blocked toilet", "Dirty seat or floor", "Dirty sink or mirror", "Bad smell", "Bin full", "Wet floor", "Something broken"]
  }
};
