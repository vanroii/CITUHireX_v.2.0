'use client';
import { useState } from 'react';
import { Icon } from '@/components/ui';

const ITEMS = [
  ['Who can see OJT postings?', 'Students only see postings that were approved by an OJT Coordinator and are still open for applications.'],
  ['Can I apply to the same posting twice?', 'No. Each student can submit one application per posting, and applications are accepted only before the deadline.'],
  ['How does a company get verified?', 'Companies register with their details. An OJT Coordinator reviews the registration and verifies or rejects it. Only verified companies can submit postings.'],
  ['How will I know my application status changed?', 'You receive a notification whenever your application status changes, and you can track it from your applications page.'],
];

export default function Faq() {
  const [closed, setClosed] = useState({}); // answers are shown by default, as in the design
  return (
    <div className="lp-faq">
      {ITEMS.map(([q, a], i) => (
        <button key={q} className={'lp-qa' + (closed[i] ? ' open' : '')} aria-expanded={!closed[i]} onClick={() => setClosed({ ...closed, [i]: !closed[i] })}>
          <div className="lp-q"><span>{q}</span><Icon name="plus" size={20} /></div>
          {!closed[i] && <div className="lp-a">{a}</div>}
        </button>
      ))}
    </div>
  );
}
