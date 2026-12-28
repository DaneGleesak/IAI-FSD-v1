/* DEMO DATA. Every building, person and price here is invented. Real data is loaded from a file and stays on the phone. */
var DEMO = {
  kind: 'iai-home', v: 1, demo: true, as_of: '', owners: ['Sam', 'Alex', 'Pat'],
  band: { open: '12', won: '$40k', collected: '$25k' }, undated: { count: 3, total: '$24,000' },
  cards: [
    { id: 'd1', owner: 'Sam', name: 'Sample Tower', place: 'Demoville', short: 'Wash or inspect?', floors: 26, feet: 340, ask: 'Wash or inspection?', why: 'It’s 340 ft, over the 200 ft ceiling. But a window quote is already out at $16,000 a cleaning.', a: 'Switch to inspection', b: 'Keep washing', da: 'Sample Tower is now an inspection. Nothing was sent.', db: 'Sample Tower stays a wash quote.' },
    { id: 'd2', owner: 'Sam', name: 'Example Arms', place: 'Mocktown', short: 'Okay the quote', floors: 8, ask: 'Okay the new quote?', why: '$12,000 for windows and facade. The old quote ran out. Two prices are on file for windows alone.', choices: [['price', 'Windows', '$5,000', '$6,000'], ['to', 'Goes to', 'Manager', 'Owner']], a: 'Okay the quote', b: 'Not yet', later: true, da: 'The quote is okayed. It’s held until you say send.' },
    { id: 'd3', owner: 'Sam', name: 'Demo Lofts', place: 'Testburg', short: 'Set a price', floors: 12, feet: 190, ask: 'What’s your price?', why: 'The quote just ran out and never had a price on it.', price: true, a: 'Save my price', b: 'Let it go', drop: true, da: 'Demo Lofts has your price. Nothing was sent.', db: 'Demo Lofts is closed out.' },
    { id: 'd4', owner: 'Alex', name: 'Won jobs', place: '$20,000', short: 'Set dates', ask: 'When do these get done?', why: 'They’re won, but none has a date on the calendar.', bars: [['Mock Plaza', 12000], ['Test House', 6000], ['Sample Row', 2000]], a: 'Pick dates', b: 'Not yet', later: true, da: 'The jobs are ready to schedule.' },
    { id: 'd5', owner: 'Pat', name: 'Placeholder Point', place: 'Demo Beach', short: '$18,000', floors: 17, ask: 'Re-date it or let it go?', why: 'The $18,000 quote ran out. One condo tower.', a: 'Re-date 30 days', b: 'Let it go', da: 'Placeholder Point has 30 more days. Nothing was sent.', db: 'Placeholder Point is closed out.' }
  ],
  clocks: [
    { id: 'd2', nick: 'Example', name: 'Example Arms', floors: 8, days: -18, amount: '$12,000', text: 'Call the manager. Ask who decides now.', call: 'Call the manager' },
    { id: 'd3', nick: 'Demo', name: 'Demo Lofts', floors: 12, days: -1, amount: 'No price yet', text: 'They have a quote with no number on it.', call: 'Call Demo Lofts', first: 'Set your price first', after: 'Your price is set. Give them the number.' },
    { id: 'd1', nick: 'Sample', name: 'Sample Tower', floors: 26, days: 14, amount: '$16,000', text: 'They asked for this bid. No answer on file since it went out.', call: 'Call the manager', first: 'Settle wash or inspection first', after: 'Call them. Say it’s an inspection now, and why.' },
    { id: 'd6', nick: 'Mock', name: 'Mock Manor', floors: 13, days: 20, amount: '$9,000', text: 'Not sent yet, and no working email. Ask the front desk who takes bids.', call: 'Call the front desk' }
  ]
};
