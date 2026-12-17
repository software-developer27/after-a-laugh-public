// The only words the app can send, and the only words the server stores (deployment standards, "Counting, privacy first").
// Each is sent once, the first time someone reaches that step. Shared by the app (src/engine/counts.ts) and worker/index.js.
export const WORDS = [
  'started',   // ticked the three boxes on the first screen
  'firstaid',  // first aid finished
  'checkin1',  // check-in 1 finished
  'checkin2',  // check-in 2 finished
  'followup1', // follow-up 1 finished
  'followup2', // follow-up 2 finished
  'closed',    // closed the course
  'daily',     // first daily writing finished
  'card',      // first short card finished
  'steps',     // first step planned in Getting back to things
];
export const WORD_PATTERN = /^[a-z0-9]{2,16}$/;
export const isWord = (w) => typeof w === 'string' && WORD_PATTERN.test(w) && WORDS.includes(w);
