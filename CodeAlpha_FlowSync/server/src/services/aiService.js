/**
 * FlowSync AI Service
 * --------------------
 * Provides "smart" planning features using local heuristics by default.
 * The interface is designed so a real LLM (OpenAI / Gemini / Anthropic)
 * can be swapped in later by replacing the implementation of each
 * exported function while keeping the same input/output contract.
 *
 * Exported features:
 *  - scoreTaskPriority(task)        -> { score, reasoning }
 *  - rankBoardTasks(tasks)          -> tasks sorted by aiScore desc, annotated
 *  - suggestDueDate(task, context)  -> { suggestedDate, reasoning }
 *  - summarizeComments(comments)    -> { summary }
 */

const PRIORITY_WEIGHTS = {
  URGENT: 4,
  HIGH: 3,
  MEDIUM: 2,
  LOW: 1,
};

const MS_PER_DAY = 1000 * 60 * 60 * 24;

/**
 * Compute an AI priority score (0-100) for a task based on:
 *  - declared priority
 *  - proximity of due date (closer = higher urgency)
 *  - whether it is overdue
 *  - number of open dependencies blocking it
 *  - age of the task (older unstarted tasks get a nudge)
 *  - estimated effort (smaller tasks get a slight boost - "quick wins")
 */
function scoreTaskPriority(task, { openBlockingCount = 0 } = {}) {
  const reasons = [];
  let score = 0;

  // 1. Base priority weight (max 40 pts)
  const priorityWeight = PRIORITY_WEIGHTS[task.priority] || 2;
  const priorityScore = priorityWeight * 10;
  score += priorityScore;
  reasons.push(`Base priority "${task.priority}" contributes ${priorityScore} pts`);

  // 2. Due date urgency (max 35 pts)
  if (task.dueDate) {
    const due = new Date(task.dueDate);
    const now = new Date();
    const daysUntilDue = (due.getTime() - now.getTime()) / MS_PER_DAY;

    if (daysUntilDue < 0) {
      score += 35;
      reasons.push(`Overdue by ${Math.abs(Math.round(daysUntilDue))} day(s) — max urgency (+35)`);
    } else if (daysUntilDue <= 1) {
      score += 32;
      reasons.push('Due within 24 hours (+32)');
    } else if (daysUntilDue <= 3) {
      score += 25;
      reasons.push(`Due in ${Math.round(daysUntilDue)} days (+25)`);
    } else if (daysUntilDue <= 7) {
      score += 15;
      reasons.push(`Due in ${Math.round(daysUntilDue)} days (+15)`);
    } else {
      score += 5;
      reasons.push(`Due in ${Math.round(daysUntilDue)} days (+5)`);
    }
  } else {
    reasons.push('No due date set (+0 urgency)');
  }

  // 3. Blocking dependencies penalty (max -15 pts)
  if (openBlockingCount > 0) {
    const penalty = Math.min(15, openBlockingCount * 5);
    score -= penalty;
    reasons.push(`Blocked by ${openBlockingCount} incomplete dependenc${openBlockingCount === 1 ? 'y' : 'ies'} (-${penalty})`);
  }

  // 4. Task age (max 10 pts) - encourages picking up stale tasks
  if (task.createdAt) {
    const ageDays = (Date.now() - new Date(task.createdAt).getTime()) / MS_PER_DAY;
    if (ageDays > 14 && task.status === 'TODO') {
      score += 10;
      reasons.push(`Task has been in TODO for ${Math.round(ageDays)} days (+10 staleness boost)`);
    } else if (ageDays > 7 && task.status === 'TODO') {
      score += 5;
      reasons.push(`Task aging in backlog (${Math.round(ageDays)} days) (+5)`);
    }
  }

  // 5. Quick win bonus (max 8 pts) - small effort tasks near completion sprint
  if (typeof task.estimatedHours === 'number') {
    if (task.estimatedHours <= 2) {
      score += 8;
      reasons.push('Low effort (\u22642h estimated) — quick win bonus (+8)');
    } else if (task.estimatedHours <= 4) {
      score += 4;
      reasons.push('Moderate effort (\u22644h estimated) (+4)');
    }
  }

  // 6. In-progress tasks get a small boost to encourage finishing started work
  if (task.status === 'IN_PROGRESS') {
    score += 7;
    reasons.push('Already in progress — finish what\'s started (+7)');
  }

  // Clamp 0-100
  score = Math.max(0, Math.min(100, Math.round(score)));

  return { score, reasoning: reasons.join('. ') + '.' };
}

/**
 * Given a list of tasks (with optional openBlockingCount per task),
 * returns the same tasks annotated with aiScore + aiReasoning,
 * sorted descending by aiScore.
 */
function rankBoardTasks(tasks) {
  return tasks
    .map((task) => {
      const { score, reasoning } = scoreTaskPriority(task, {
        openBlockingCount: task.openBlockingCount || 0,
      });
      return { ...task, aiScore: score, aiReasoning: reasoning };
    })
    .sort((a, b) => b.aiScore - a.aiScore);
}

/**
 * Suggests a due date for a task based on:
 *  - estimated hours (converted to working days at 6h/day)
 *  - the latest due date among its dependencies (cannot finish before blockers)
 *  - current team workload (number of tasks already due in the same window)
 *
 * @param {object} task - { estimatedHours, priority, createdAt }
 * @param {object} context - {
 *    dependencyDueDates: Date[]  // due dates of tasks this one depends on
 *    teamLoadByDate: Record<string, number> // ISO date -> count of tasks due that day
 * }
 */
function suggestDueDate(task, context = {}) {
  const { dependencyDueDates = [], teamLoadByDate = {} } = context;
  const reasons = [];

  const WORK_HOURS_PER_DAY = 6;
  const estimatedHours = typeof task.estimatedHours === 'number' && task.estimatedHours > 0
    ? task.estimatedHours
    : 4; // default assumption

  let workingDaysNeeded = Math.ceil(estimatedHours / WORK_HOURS_PER_DAY);
  if (workingDaysNeeded < 1) workingDaysNeeded = 1;
  reasons.push(`Estimated ${estimatedHours}h \u2248 ${workingDaysNeeded} working day(s) at ${WORK_HOURS_PER_DAY}h/day`);

  // Priority urgency multiplier - higher priority = sooner target
  const urgencyDays = {
    URGENT: 1,
    HIGH: 2,
    MEDIUM: 4,
    LOW: 7,
  }[task.priority] || 4;

  let baseDate = new Date();
  baseDate.setDate(baseDate.getDate() + Math.max(workingDaysNeeded, 1));

  // Respect dependency completion dates - cannot be due before the latest blocker
  if (dependencyDueDates.length > 0) {
    const latestDependencyDue = dependencyDueDates
      .map((d) => new Date(d))
      .sort((a, b) => b.getTime() - a.getTime())[0];

    if (latestDependencyDue > baseDate) {
      baseDate = new Date(latestDependencyDue);
      baseDate.setDate(baseDate.getDate() + 1); // 1 day buffer after dependency
      reasons.push('Adjusted to start after latest dependency due date (+1 day buffer)');
    }
  }

  // Cap by urgency - don't let low-priority tasks drift further than urgencyDays * 2
  const urgencyCap = new Date();
  urgencyCap.setDate(urgencyCap.getDate() + urgencyDays * 3);
  if (baseDate > urgencyCap && task.priority === 'URGENT') {
    baseDate = urgencyCap;
    reasons.push('Capped by URGENT priority to avoid excessive delay');
  }

  // Workload balancing - if the suggested date is already overloaded, nudge forward
  let isoDate = baseDate.toISOString().split('T')[0];
  let nudges = 0;
  while ((teamLoadByDate[isoDate] || 0) >= 3 && nudges < 5) {
    baseDate.setDate(baseDate.getDate() + 1);
    isoDate = baseDate.toISOString().split('T')[0];
    nudges += 1;
  }
  if (nudges > 0) {
    reasons.push(`Shifted forward ${nudges} day(s) to balance team workload (3+ tasks already due on earlier dates)`);
  }

  return {
    suggestedDate: baseDate.toISOString(),
    reasoning: reasons.join('. ') + '.',
  };
}

/**
 * Extractive summarizer for a task's comment thread.
 * No external API required - picks representative sentences using
 * simple frequency / length heuristics. Designed to be replaceable
 * with an LLM call (e.g. Gemini) that takes the same comments array.
 *
 * @param {Array<{authorName: string, content: string, createdAt: string}>} comments
 */
function summarizeComments(comments) {
  if (!comments || comments.length === 0) {
    return { summary: 'No comments yet on this task.' };
  }

  if (comments.length <= 2) {
    const combined = comments
      .map((c) => `${c.authorName}: ${c.content}`)
      .join(' | ');
    return { summary: `Discussion (${comments.length} comment${comments.length > 1 ? 's' : ''}): ${combined}` };
  }

  // Tokenize all comments into sentences
  const allSentences = [];
  comments.forEach((c) => {
    const sentences = c.content
      .split(/(?<=[.!?])\s+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    sentences.forEach((s) => allSentences.push({ text: s, author: c.authorName }));
  });

  // Word frequency map (simple, ignoring common stopwords)
  const stopwords = new Set([
    'the', 'a', 'an', 'is', 'are', 'was', 'were', 'to', 'and', 'of', 'in',
    'on', 'for', 'this', 'that', 'it', 'with', 'as', 'be', 'or', 'we', 'i',
    'you', 'will', 'can', 'has', 'have', 'at', 'by', 'from', 'but', 'not',
  ]);
  const freq = {};
  allSentences.forEach(({ text }) => {
    text.toLowerCase().match(/[a-z0-9']+/g)?.forEach((word) => {
      if (!stopwords.has(word)) {
        freq[word] = (freq[word] || 0) + 1;
      }
    });
  });

  // Score each sentence by sum of its word frequencies, normalized by length
  const scored = allSentences.map((s) => {
    const words = s.text.toLowerCase().match(/[a-z0-9']+/g) || [];
    const rawScore = words.reduce((sum, w) => sum + (freq[w] || 0), 0);
    const lengthPenalty = Math.max(words.length, 1);
    return { ...s, score: rawScore / lengthPenalty };
  });

  // Take top 3 sentences, preserving original chronological order
  const topSentences = [...scored]
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const topTexts = new Set(topSentences.map((t) => t.text));
  const orderedSummarySentences = allSentences
    .filter((s) => topTexts.has(s.text))
    .map((s) => s.text);

  const participantCount = new Set(comments.map((c) => c.authorName)).size;

  return {
    summary: `Summary of ${comments.length} comments from ${participantCount} participant(s): ${orderedSummarySentences.join(' ')}`,
  };
}

module.exports = {
  scoreTaskPriority,
  rankBoardTasks,
  suggestDueDate,
  summarizeComments,
};
