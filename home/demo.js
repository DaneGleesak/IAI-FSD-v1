/* DEMO DATA. Every building, person and price here is invented. Real data is loaded from a file and stays on the phone.
   ends = days from today until the quote runs out, sent = days since it went out. */
var DEMO = {
  kind: 'iai-home', v: 2, demo: true, as_of: '', owners: ['Sam', 'Alex', 'Pat'], band: { won: '$40k', collected: '$25k' },
  cards: [
    { id: 'd1', owner: 'Sam', name: 'Sample Tower', place: 'Demoville', short: 'Wash or inspect?', ask: 'Wash or inspection?', why: 'It’s 340 ft, over the 200 ft ceiling. But a window quote is already out at $16,000 a cleaning.', a: 'Switch to inspection', b: 'Keep washing', da: 'Sample Tower is now an inspection. Nothing was sent.', db: 'Sample Tower stays a wash quote.' },
    { id: 'd2', owner: 'Sam', name: 'Example Arms', place: 'Mocktown', short: 'Okay the quote', ask: 'Okay the new quote?', why: '$12,000 for windows and facade. The old quote ran out. Two prices are on file for windows alone.', choices: [['price', 'Windows', '$5,000', '$6,000'], ['to', 'Goes to', 'Manager', 'Owner']], a: 'Okay the quote', b: 'Not yet', later: true, da: 'The quote is okayed. It’s held until you say send.' },
    { id: 'd3', owner: 'Sam', name: 'Demo Lofts', place: 'Testburg', short: 'Set a price', ask: 'What’s your price?', why: 'The quote just ran out and never had a price on it.', price: true, a: 'Save my price', b: 'Let it go', drop: true, da: 'Demo Lofts has your price. Nothing was sent.', db: 'Demo Lofts is closed out.' },
    { id: 'jobs', owner: 'Alex', name: 'Won jobs', place: '$20,000', short: 'Set dates', ask: 'When do these get done?', why: 'They’re won, but none has a date on the calendar.', bars: [['Mock Plaza', 12000], ['Test House', 6000], ['Sample Row', 2000]], a: 'Pick dates', b: 'Not yet', later: true, da: 'The jobs are ready to schedule.' },
    { id: 'd5', owner: 'Pat', name: 'Placeholder Point', place: 'Demo Beach', short: 'Re-date $18,000', ask: 'Re-date it or let it go?', why: 'The $18,000 quote ran out. One condo tower.', a: 'Re-date 30 days', b: 'Let it go', drop: true, da: 'Placeholder Point has 30 more days. Nothing was sent.', db: 'Placeholder Point is closed out.' }
  ],
  quotes: [
    { id: 'd1', name: 'Sample Tower', place: 'Demoville', area: 'Demo City', owner: 'Sam', amount: 16000, state: 'open', sent: 16, ends: 14, floors: 26, feet: 340, company: 'Invented Property Co.', who: 'Jordan Sample', address: '1 Test Ave', text: 'They asked for this bid. No answer on file since it went out.', call: 'Call Jordan', first: 'Settle wash or inspection first', after: 'Call Jordan. Say it’s an inspection now, and why.' },
    { id: 'd2', name: 'Example Arms', place: 'Mocktown', area: 'Demo City', owner: 'Sam', amount: 12000, state: 'open', sent: 48, ends: -18, floors: 8, company: 'Example Homes', who: 'Casey Example', text: 'Call Casey. Ask who decides now.', call: 'Call Casey' },
    { id: 'd3', name: 'Demo Lofts', place: 'Testburg', area: 'Testburg', owner: 'Sam', amount: 0, state: 'open', sent: 31, ends: -1, floors: 12, feet: 190, who: 'Riley Demo', text: 'They have a quote with no number on it.', call: 'Call Riley', first: 'Set your price first', after: 'Your price is set. Give Riley the number.' },
    { id: 'd4', name: 'Mock Manor', place: 'Demoville', area: 'Demo City', owner: 'Sam', amount: 9000, state: 'ready', ends: 20, floors: 13, text: 'Not sent yet, and no working email. Ask the front desk who takes bids.', call: 'Call the front desk' },
    { id: 'd5', name: 'Placeholder Point', place: 'Demo Beach', area: 'Demo Coast', owner: 'Pat', amount: 18000, state: 'open', sent: 43, ends: -13, floors: 17, feet: 175, who: 'Morgan Mock', call: 'Call Morgan' },
    { id: 'd6', name: 'Fake Street Flats', place: 'Mocktown', area: 'Demo City', owner: 'Alex', amount: 14500, state: 'open', sent: 150, who: 'Jordan Sample', floors: 5 },
    { id: 'd7', name: 'Fake Street Flats', place: 'Mocktown', area: 'Demo City', owner: 'Alex', amount: 7400, state: 'open', sent: 104, who: 'Jordan Sample', floors: 5 },
    { id: 'd8', name: 'Invented Inn', place: 'Testburg', area: 'Testburg', owner: 'Alex', amount: 5200, state: 'open', sent: 88, who: 'Casey Example', floors: 6, feet: 70 },
    { id: 'd9', name: 'Pretend Plaza', place: 'Demo Beach', area: 'Demo Coast', owner: 'Pat', amount: 31000, state: 'open', sent: 52, who: 'Morgan Mock', floors: 11, feet: 128 },
    { id: 'd10', name: 'Nowhere Center', place: 'Farville', area: 'Far away', owner: 'Alex', amount: 39000, state: 'open', sent: 55, who: 'Avery Placeholder', note: 'A budget number, not a firm price.', soft: true },
    { id: 'w1', name: 'Mock Plaza', place: 'Demoville', area: 'Demo City', owner: 'Alex', amount: 12000, state: 'won', floors: 9 },
    { id: 'w2', name: 'Test House', place: 'Testburg', area: 'Testburg', owner: 'Alex', amount: 6000, state: 'won', floors: 7 },
    { id: 'w3', name: 'Sample Row', place: 'Mocktown', area: 'Demo City', owner: 'Sam', amount: 2000, state: 'won', floors: 4 }
  ]
};
