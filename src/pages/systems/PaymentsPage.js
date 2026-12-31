import React from 'react';
import PaymentsDiagram from './PaymentsDiagram';
import SystemLayout from './SystemLayout';

export default function PaymentsPage() {
  const stage = <PaymentsDiagram />;

  return (
    <SystemLayout
      eyebrow="Backend architecture · 503 Success"
      title={
        <>
          One API for seven processors, and it <em>never sees a card.</em>
        </>
      }
      intro="I designed the payment service behind 503 Success: a stateless API between the pharmacy portals and seven card processors. Portals send one request shape, a driver translates it for whichever processor the pharmacy uses, and one normalized answer comes back."
      stack={['PHP 8.3', 'Slim 4', 'libsodium', 'Terraform', 'AWS ECS Fargate', 'CloudFront + WAF', 'GitHub Actions']}
      note="Processor names are hidden. The endpoints, and which ones each driver supports, are the real ones."
      stage={stage}
      stats={[
        { value: '7', label: 'processor drivers behind one interface' },
        { value: '0', label: 'card numbers stored or seen' },
        { value: '0', label: 'databases: fully stateless' },
        { value: '1.1 s → 0.006 ms', label: 'app-key check after a hashing redesign' },
        { value: '226+', label: 'automated tests' },
      ]}
      decisions={[
        { title: 'Stateless by design', body: 'No database, no stored credentials. Everything the service needs arrives with the request or inside an encrypted, expiring session envelope, so there is nothing at rest to steal.' },
        { title: 'Card data never touches the server', body: "Cards are typed into each processor's own hosted field. Our service only ever handles one-time tokens, which keeps the PCI footprint small." },
        { title: 'Results are signed', body: 'The portal generates a signing key per session. Every browser-side result carries a signature, so a forged "paid" message is rejected.' },
        { title: 'Idempotent end to end', body: "Each request's idempotency key is mapped onto the processor's own mechanism, and hashed for processors with short reference fields. A retry can't charge twice." },
        { title: 'New portals without a redeploy', body: 'A new portal goes live by issuing it an app key. Keys rotate through two slots with zero downtime.' },
        { title: 'Self-healing records', body: "The portal sweeps for refunds that didn't land, retrying on exponential backoff, and for charges that went through but were never recorded." },
        { title: 'Opt-in driver capabilities', body: 'A small core interface plus separate capability interfaces. Each driver declares what it supports in a manifest, and the API only offers what that processor can do.' },
        { title: 'Tamper watch on payment pages', body: 'Every script on the payment pages is baselined. CI and a weekly production check fail if anything changes unexpectedly.' },
      ]}
      next={{ to: '/work/support-bot', label: 'Next: Support assistant' }}
    />
  );
}
