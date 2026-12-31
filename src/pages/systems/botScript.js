/* Hard-coded replay for the support assistant diagram. The themes,
   questions and answers are generic on purpose: nothing here describes the
   real product's screens, data or security. */

export const THEMES = [
  'Orders',
  'Patients',
  'Billing',
  'Shipping',
  'Account & team',
  'Products',
  'Reports',
  'Notifications',
];

export const QUESTIONS = [
  {
    q: 'How do I reorder for a returning patient?',
    theme: 'Orders',
    sources: ['Orders · Reorders', 'Patients · Order history'],
    log: [
      'scan map ▸ 1,000 entries',
      'match ▸ "reorder" · "returning patient"',
      'open ▸ Orders / reorders',
      'open ▸ Patients / order history',
      'note ▸ reorders use current pricing',
      'check ▸ answer only from sources',
      'compose ▸ 3 steps · plain language',
    ],
    a: "Open the patient's profile, pick the past order, and choose Reorder. Check the quantities and shipping, then submit. Heads up: a reorder uses today's pricing, not the original order's.",
  },
  {
    q: 'Where can I check the status of an order?',
    theme: 'Orders',
    sources: ['Orders · Tracking', 'Notifications · Order updates'],
    log: [
      'scan map ▸ 1,000 entries',
      'match ▸ "status" · "order"',
      'open ▸ Orders / tracking',
      'open ▸ Notifications / order updates',
      'check ▸ answer only from sources',
      'compose ▸ 2 steps · plain language',
    ],
    a: "Go to Orders and search by patient name or order number. Each order shows the stage it's in, and you'll get a notification when it ships.",
  },
  {
    q: 'How do I add someone from my office to my account?',
    theme: 'Account & team',
    sources: ['Account & team · Inviting members', 'Account & team · Roles'],
    log: [
      'scan map ▸ 1,000 entries',
      'match ▸ "add someone" · "office" · "account"',
      'open ▸ Account & team / inviting members',
      'open ▸ Account & team / roles',
      'note ▸ only account owners can invite',
      'check ▸ answer only from sources',
      'compose ▸ 3 steps · plain language',
    ],
    a: "In your account settings, open Team and choose Invite member, then pick their role. They'll get an email to set up their login. Only the account owner can send invites.",
  },
  {
    q: 'Can I change the shipping address on an order?',
    theme: 'Shipping',
    sources: ['Shipping · Editing an address', 'Orders · Order stages'],
    log: [
      'scan map ▸ 1,000 entries',
      'match ▸ "change" · "shipping address"',
      'open ▸ Shipping / editing an address',
      'open ▸ Orders / order stages',
      'note ▸ locked once the order is processing',
      'check ▸ answer only from sources',
      'compose ▸ 2 steps · plain language',
    ],
    a: "Yes, while the order is still pending. Open the order, choose Edit shipping and save. Once it's being processed the address is locked, so reach out to support instead.",
  },
  {
    q: 'Why was a card payment declined?',
    theme: 'Billing',
    sources: ['Billing · Declined payments', 'Billing · Payment links'],
    log: [
      'scan map ▸ 1,000 entries',
      'match ▸ "declined" · "card payment"',
      'open ▸ Billing / declined payments',
      'open ▸ Billing / payment links',
      'check ▸ no guessing about the bank\'s reason',
      'compose ▸ 2 steps · plain language',
    ],
    a: "Declines come from the card's bank, not from the portal, so we can't see the exact reason. Ask the patient to check with their bank or use another card, then resend the payment link from the order.",
  },
];
