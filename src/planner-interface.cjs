'use strict';
// Semantic planning interface. The planner (an AI) is the creative director; this module only
// (1) packages the request and (2) loads the returned JSON. No network calls are made here.
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');

const PROVIDERS = {
  // M1: plans authored by Claude in-session and saved to plans/<story>.plan.json.
  'claude-json': {
    enabled: true,
    load: storyId => JSON.parse(fs.readFileSync(path.join(ROOT, 'plans', `${storyId}.plan.json`), 'utf8')),
  },
  // Future: lightweight local LLM (e.g. via Ollama). Disabled: needs approval for any model download.
  'local-llm': {
    enabled: false,
    load: () => { throw Error('local-llm provider is not enabled. It requires your approval before any model download/install.'); },
  },
};

const RULES = [
  'Plan from the ORIGINAL script meaning; the transcript is only used for timing.',
  'Anchor each shot to {sentence, word} of the script. Never write frame numbers.',
  'Choose locations because the story needs them. Never use a placeholder/default location; reuse a location when the story stays there (continuity), change it when the story moves.',
  'Every shot needs an action that serves the sentence. The first shot must show a meaningful visual event within its first 20%.',
  'Respect negation: "poorly equipped hospitals" must never be shown as a thriving hospital. Explain the depiction in meaning.negationHandling.',
  'Mark claims: factual (sourceNeeded:true), fiction (named illustrative characters), hypothetical (imagine/would/could), concept, opinion, question, cta. Keep hedges such as "allegedly" in meaning.qualifier or an overlay.',
  'Use any asset the story needs - the validator reports what V4 cannot render yet. Do not downgrade the idea to fit the inventory silently.',
  'Track prop holders and location state across shots; set continuity.timeJump or continuity.changes when they change.',
  'Avoid repeating the same picture; an intentional visual callback must set continuity.callbackOf.',
];

function buildPlannerRequest(storyId, scriptText, analysis, timing, caps, schema) {
  return {
    task: 'Write a Noa V5 storyboard plan as JSON matching the schema.',
    storyId, rules: RULES,
    script: scriptText,
    sentences: analysis.sentences.map(s => ({id: s.id, text: s.text, words: s.words.length, claimHint: s.claimHint, mustQualify: s.mustQualify, negations: s.negations,
      seconds: +(timing.sentenceSpans[s.id].end - timing.sentenceSpans[s.id].start).toFixed(2)})),
    narration: {source: timing.source, duration: +timing.duration.toFixed(2)},
    capabilities: caps,
    schema,
  };
}

function loadPlan(storyId, provider = 'claude-json') {
  const p = PROVIDERS[provider];
  if (!p) throw Error(`Unknown planner provider ${provider}`);
  return p.load(storyId);
}

module.exports = {buildPlannerRequest, loadPlan, PROVIDERS, RULES};
