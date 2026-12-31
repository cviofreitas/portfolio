import React from 'react';
import BotDiagram from './BotDiagram';
import SystemLayout from './SystemLayout';

export default function SupportBotPage() {
  return (
    <SystemLayout
      theme="bot"
      eyebrow="AI support agent · 503 Success"
      title={
        <>
          A support agent that knows a 1.1M-token manual <em>without reading all of it.</em>
        </>
      }
      intro="I designed an AI assistant that answers my team’s “how do I…” questions in chat. Every answer has to come from our support knowledge base, which grew too large for a model to read at once. So instead of sending everything, the model navigates a map and reads only the sections it needs."
      stack={['TypeScript', 'Node.js', 'LLM tool use', 'Cached context', 'CI-gated knowledge base']}
      note="Illustrative replay: the questions, answers and themes are made up and hard-coded. The way it routes a question and reads only what it needs is the real design."
      stage={<BotDiagram />}
      stats={[
        { value: '~300', label: 'knowledge sections in 12 areas' },
        { value: '1.1M → ~90k', label: 'tokens per question, using the map' },
        { value: '≤ 3', label: 'reading rounds, max 8 sections' },
        { value: '255', label: 'known traps attached to sections' },
        { value: '1', label: 'tool: read sections' },
      ]}
      decisions={[
        { title: 'A map instead of embeddings', body: 'Each section gets a short map entry: what it answers, how people actually phrase it (abbreviations, pasted errors), who asks, and related sections. The model reasons over the map and picks what to read.' },
        { title: 'Bounded tool use', body: 'One tool with strict input checks. At most 3 reading rounds and 8 sections per question; after that, tools switch off and it has to answer.' },
        { title: 'Known traps travel with their sections', body: 'Documented gotchas and misleading behaviour are attached to every section they affect, so the answer warns about them automatically.' },
        { title: 'Answers only from what it read', body: 'It never answers from a map entry alone, never invents steps or prices, writes for non-technical staff, and says when the docs don\'t cover something.' },
        { title: 'One cached context for every question', body: 'The rules, core and map form a cached prefix shared by every question. Docs update once per release, which keeps that cache warm and the cost per question low.' },
        { title: "Bad docs can't ship", body: 'The same validation runs in CI and when the assistant starts. A malformed section or map entry blocks the deploy, and the assistant refuses to start on a broken knowledge base.' },
        { title: 'Written per audience', body: 'Every section opens with a short answer for whoever is asking (pharmacy staff, prescribers or outsiders), using the same template throughout.' },
      ]}
      next={{ to: '/', state: { to: 'work' }, label: 'Back to all work' }}
    />
  );
}
