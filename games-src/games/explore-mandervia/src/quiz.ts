import type { CharacterDefinition } from './data/characters.ts';
import type { CharacterSystem, GhostCharacter } from './world/characters.ts';

interface AnswerRecord {
  pickedIndex: number;
  correct: boolean;
}

interface ScoreEntry {
  name: string;
  score: number;
  maxScore: number;
  met: number;
  total: number;
  date: string;
}

const SCORES_KEY = 'mandervia_quiz_scores_v1';
const PLAYER_NAME_KEY = 'mandervia_player_name_v1';
const POINTS_PER_CORRECT = 100;

export interface QuizController {
  isModalOpen(): boolean;
  setNearbyCharacter(character: GhostCharacter | null, touchUi: boolean): void;
  tryOpenNearby(): boolean;
  openScoreboard(): void;
}

function loadScores(): ScoreEntry[] {
  try {
    const raw = window.localStorage.getItem(SCORES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveScores(entries: ScoreEntry[]): void {
  try {
    window.localStorage.setItem(SCORES_KEY, JSON.stringify(entries.slice(0, 8)));
  } catch {
    // Ignore storage quota / private mode failures
  }
}

function getInitials(name: string): string {
  const parts = name.replace(/^Dr\s+/i, '').trim().split(/\s+/);
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export function createQuizController(
  characters: readonly CharacterDefinition[],
  characterSystem: CharacterSystem,
  onCloseFocus: () => void
): QuizController {
  // HUD & Modal DOM elements
  const quizHudEl = document.getElementById('quiz-hud')!;
  const openScoreboardBtn = document.getElementById('open-scoreboard')!;
  const talkPromptBtn = document.getElementById('talk-prompt')!;

  const dialogOverlay = document.getElementById('dialog-overlay')!;
  const dialogBadge = document.getElementById('dialog-badge')!;
  const dialogName = document.getElementById('dialog-name')!;
  const dialogMeta = document.getElementById('dialog-meta')!;
  const dialogGreeting = document.getElementById('dialog-greeting')!;
  const dialogCategory = document.getElementById('dialog-category')!;
  const dialogQuestion = document.getElementById('dialog-question')!;
  const dialogOptions = document.getElementById('dialog-options')!;
  const dialogFeedback = document.getElementById('dialog-feedback')!;
  const dialogContinueBtn = document.getElementById('dialog-continue')!;
  const dialogCloseBtn = document.getElementById('dialog-close')!;

  const scoreOverlay = document.getElementById('score-overlay')!;
  const scoreSummary = document.getElementById('score-summary')!;
  const scoreRoster = document.getElementById('score-roster')!;
  const playerNameInput = document.getElementById('player-name') as HTMLInputElement;
  const saveScoreBtn = document.getElementById('save-score')!;
  const scoreSavedMsg = document.getElementById('score-saved-msg')!;
  const highScoresList = document.getElementById('high-scores-list')!;
  const clearScoresBtn = document.getElementById('clear-scores') as HTMLButtonElement;
  const clearConfirmBox = document.getElementById('clear-confirm')!;
  const clearCancelBtn = document.getElementById('clear-cancel')!;
  const clearYesBtn = document.getElementById('clear-yes')!;
  const newRunBtn = document.getElementById('new-run')!;
  const scoreCloseBtn = document.getElementById('score-close')!;

  const answered = new Map<string, AnswerRecord>();
  let score = 0;
  let nearby: GhostCharacter | null = null;
  let runSaved = false;

  const maxScore = characters.length * POINTS_PER_CORRECT;

  try {
    playerNameInput.value = window.localStorage.getItem(PLAYER_NAME_KEY) ?? '';
  } catch {
    // ignore
  }

  const updateHud = () => {
    quizHudEl.textContent = `Quiz: ${score} pts · ${answered.size}/${characters.length} met`;
  };
  updateHud();

  const closeAllModals = () => {
    dialogOverlay.classList.remove('open');
    scoreOverlay.classList.remove('open');
    clearConfirmBox.classList.remove('open');
    onCloseFocus();
  };

  const renderHighScores = () => {
    const entries = loadScores();
    clearScoresBtn.disabled = entries.length === 0;
    highScoresList.innerHTML = '';
    if (entries.length === 0) {
      const li = document.createElement('li');
      li.className = 'empty-scores';
      li.textContent = 'No saved scores yet. Meet characters around Mander City and save your run!';
      highScoresList.appendChild(li);
      return;
    }

    entries.forEach((entry, idx) => {
      const li = document.createElement('li');
      li.innerHTML = `
        <span class="rank">#${idx + 1}</span>
        <span class="player">${escapeHtml(entry.name)}</span>
        <span class="pts">${entry.score}/${entry.maxScore}</span>
        <span class="meta">${entry.met}/${entry.total} · ${escapeHtml(entry.date)}</span>
      `;
      highScoresList.appendChild(li);
    });
  };

  const renderRoster = () => {
    scoreRoster.innerHTML = '';
    for (const char of characters) {
      const rec = answered.get(char.id);
      const pill = document.createElement('span');
      if (rec) {
        pill.className = `roster-pill ${rec.correct ? 'correct' : 'missed'}`;
        pill.textContent = `${rec.correct ? '✓' : '✗'} ${char.name}`;
      } else {
        pill.className = 'roster-pill unknown';
        pill.textContent = '? Undiscovered';
      }
      scoreRoster.appendChild(pill);
    }
  };

  const openScoreboard = () => {
    dialogOverlay.classList.remove('open');
    clearConfirmBox.classList.remove('open');
    scoreSummary.textContent = `${score} / ${maxScore} points · ${answered.size} of ${characters.length} characters discovered`;
    scoreSavedMsg.textContent = runSaved ? 'Score saved for this run.' : '';
    (saveScoreBtn as HTMLButtonElement).disabled = answered.size === 0 || runSaved;
    renderRoster();
    renderHighScores();
    scoreOverlay.classList.add('open');
  };

  const renderDialog = (character: GhostCharacter) => {
    const { def } = character;
    const existing = answered.get(def.id);

    dialogBadge.textContent = getInitials(def.name);
    dialogBadge.style.background = def.appearance.badgeColor;
    dialogName.textContent = def.name;
    dialogMeta.textContent = `${def.role} · ${def.locationName}`;
    dialogGreeting.textContent = `“${def.greeting}”`;
    dialogCategory.textContent = def.quiz.categoryLabel;
    dialogCategory.className = `dialog-category ${def.quiz.category}`;
    dialogQuestion.textContent = def.quiz.question;
    dialogOptions.innerHTML = '';

    const showFeedback = (rec: AnswerRecord) => {
      const reply = rec.correct ? def.quiz.correctReply : def.quiz.wrongReply;
      dialogFeedback.className = `dialog-feedback visible ${rec.correct ? 'correct' : 'wrong'}`;
      dialogFeedback.textContent = `${rec.correct ? `+${POINTS_PER_CORRECT} pts — ` : ''}${reply}`;
      dialogContinueBtn.textContent =
        answered.size === characters.length ? 'View Final Scoreboard' : 'Continue Exploring';
      dialogContinueBtn.style.display = 'inline-block';
    };

    def.quiz.options.forEach((optText, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quiz-option';
      btn.textContent = optText;

      if (existing) {
        btn.disabled = true;
        if (idx === def.quiz.correctIndex) btn.classList.add('is-correct');
        else if (idx === existing.pickedIndex) btn.classList.add('is-wrong');
      } else {
        btn.addEventListener('click', () => {
          const correct = idx === def.quiz.correctIndex;
          const record: AnswerRecord = { pickedIndex: idx, correct };
          answered.set(def.id, record);
          if (correct) score += POINTS_PER_CORRECT;
          runSaved = false;
          character.setCompleted(true);
          updateHud();

          // Lock all buttons and mark correct/wrong
          const allBtns = dialogOptions.querySelectorAll('button');
          allBtns.forEach((b, bIdx) => {
            (b as HTMLButtonElement).disabled = true;
            if (bIdx === def.quiz.correctIndex) b.classList.add('is-correct');
            else if (bIdx === idx) b.classList.add('is-wrong');
          });
          showFeedback(record);
        });
      }

      dialogOptions.appendChild(btn);
    });

    if (existing) {
      showFeedback(existing);
    } else {
      dialogFeedback.className = 'dialog-feedback';
      dialogFeedback.textContent = '';
      dialogContinueBtn.style.display = 'none';
    }

    dialogOverlay.classList.add('open');
  };

  // Wire buttons
  talkPromptBtn.addEventListener('click', () => {
    if (nearby && !isModalOpen()) {
      renderDialog(nearby);
    }
  });

  dialogCloseBtn.addEventListener('click', closeAllModals);
  dialogContinueBtn.addEventListener('click', () => {
    if (answered.size === characters.length) {
      openScoreboard();
    } else {
      closeAllModals();
    }
  });

  openScoreboardBtn.addEventListener('click', openScoreboard);
  scoreCloseBtn.addEventListener('click', closeAllModals);

  saveScoreBtn.addEventListener('click', () => {
    const cleanName = playerNameInput.value.trim().slice(0, 24) || 'Mandervia Explorer';
    try {
      window.localStorage.setItem(PLAYER_NAME_KEY, cleanName);
    } catch {
      // ignore
    }
    const entries = loadScores();
    entries.push({
      name: cleanName,
      score,
      maxScore,
      met: answered.size,
      total: characters.length,
      date: new Date().toLocaleDateString(),
    });
    entries.sort((a, b) => b.score - a.score || b.met - a.met);
    saveScores(entries);
    runSaved = true;
    (saveScoreBtn as HTMLButtonElement).disabled = true;
    scoreSavedMsg.textContent = `Saved ${score}/${maxScore} as "${cleanName}"!`;
    renderHighScores();
  });

  clearScoresBtn.addEventListener('click', () => {
    clearConfirmBox.classList.add('open');
  });

  clearCancelBtn.addEventListener('click', () => {
    clearConfirmBox.classList.remove('open');
  });

  clearYesBtn.addEventListener('click', () => {
    try {
      window.localStorage.removeItem(SCORES_KEY);
    } catch {
      // ignore
    }
    clearConfirmBox.classList.remove('open');
    runSaved = false;
    (saveScoreBtn as HTMLButtonElement).disabled = answered.size === 0;
    scoreSavedMsg.textContent = 'All saved high scores cleared.';
    renderHighScores();
  });

  newRunBtn.addEventListener('click', () => {
    answered.clear();
    score = 0;
    runSaved = false;
    characterSystem.resetCompleted();
    updateHud();
    closeAllModals();
  });

  // Escape closes any open modal
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape' && isModalOpen()) {
      e.preventDefault();
      closeAllModals();
    }
  });

  const isModalOpen = () =>
    dialogOverlay.classList.contains('open') || scoreOverlay.classList.contains('open');

  return {
    isModalOpen,
    openScoreboard,
    setNearbyCharacter(character, touchUi) {
      nearby = character;
      if (character && !isModalOpen()) {
        const done = answered.has(character.def.id);
        const keyHint = touchUi ? '' : ' (E)';
        talkPromptBtn.textContent = done
          ? `Speak again with ${character.def.name}${keyHint}`
          : `Talk to ${character.def.name}${keyHint}`;
        talkPromptBtn.classList.add('visible');
      } else {
        talkPromptBtn.classList.remove('visible');
      }
    },
    tryOpenNearby() {
      if (isModalOpen() || !nearby) return false;
      renderDialog(nearby);
      return true;
    },
  };
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
