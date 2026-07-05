// =============================================
// ELEMENTS
// =============================================
const hoursEl    = document.getElementById('hours');
const minutesEl  = document.getElementById('minutes');
const secondsEl  = document.getElementById('seconds');
const msEl       = document.getElementById('milliseconds');
const statusPill = document.getElementById('statusPill');
const ringProgress = document.getElementById('ringProgress');

const startBtn   = document.getElementById('startBtn');
const resetBtn   = document.getElementById('resetBtn');
const lapBtn     = document.getElementById('lapBtn');
const clearBtn   = document.getElementById('clearBtn');

const lapContainer  = document.getElementById('lapContainer');
const lapList       = document.getElementById('lapList');
const lapCountBadge = document.getElementById('lapCountBadge');

const playIcon    = document.getElementById('playIcon');
const pauseIcon   = document.getElementById('pauseIcon');
const mainBtnText = document.getElementById('mainBtnText');

// =============================================
// STATE

let timer        = null;
let startTime    = 0;
let elapsedTime  = 0;
let isRunning    = false;
let lapCount     = 0;
let lapTimes     = [];      // stores each lap's elapsed at click
let lastLapTime  = 0;       // for calculating individual lap duration

// SVG ring circumference: 2 * PI * 130 = 816.81
const CIRCUMFERENCE = 2 * Math.PI * 130;

// =============================================
// HELPERS
// =============================================
function pad(n) {
  return String(Math.floor(n)).padStart(2, '0');
}

function msToObj(ms) {
  return {
    h: Math.floor(ms / 3600000),
    m: Math.floor((ms % 3600000) / 60000),
    s: Math.floor((ms % 60000) / 1000),
    ms: Math.floor((ms % 1000) / 10)
  };
}

function formatTime(ms) {
  const t = msToObj(ms);
  return `${pad(t.h)}:${pad(t.m)}:${pad(t.s)}.${pad(t.ms)}`;
}

// =============================================
// UPDATE CLOCK DISPLAY
// =============================================
function updateDisplay(ms) {
  const t = msToObj(ms);
  hoursEl.textContent   = pad(t.h);
  minutesEl.textContent = pad(t.m);
  secondsEl.textContent = pad(t.s);
  msEl.textContent      = pad(t.ms);

  // Update SVG ring — full rotation every 60 seconds
  const secondsFraction = (ms % 60000) / 60000;
  const offset = CIRCUMFERENCE - (secondsFraction * CIRCUMFERENCE);
  ringProgress.style.strokeDashoffset = offset;
}

// =============================================
// SET STATUS
// =============================================
function setStatus(text, cls) {
  statusPill.textContent = text;
  statusPill.className   = `status-pill ${cls}`;
}

// =============================================
// START / PAUSE
// =============================================
startBtn.addEventListener('click', () => {

  if (isRunning) {
    // ---- PAUSE ----
    isRunning = false;
    clearInterval(timer);

    playIcon.style.display  = 'block';
    pauseIcon.style.display = 'none';
    mainBtnText.textContent = 'Resume';
    startBtn.classList.remove('is-running');

    setStatus('● PAUSED', 'paused');
    lapBtn.disabled = true;

  } else {
    // ---- START / RESUME ----
    isRunning = true;
    startTime = Date.now() - elapsedTime;

    timer = setInterval(() => {
      elapsedTime = Date.now() - startTime;
      updateDisplay(elapsedTime);
    }, 10);

    playIcon.style.display  = 'none';
    pauseIcon.style.display = 'block';
    mainBtnText.textContent = 'Pause';
    startBtn.classList.add('is-running');

    setStatus('● RUNNING', 'running');
    lapBtn.disabled   = false;
    resetBtn.disabled = false;
  }
});

// =============================================
// RESET
// =============================================
resetBtn.addEventListener('click', () => {
  isRunning = false;
  clearInterval(timer);

  elapsedTime  = 0;
  lapCount     = 0;
  lapTimes     = [];
  lastLapTime  = 0;

  updateDisplay(0);
  ringProgress.style.strokeDashoffset = CIRCUMFERENCE;

  lapList.innerHTML            = '';
  lapContainer.style.display   = 'none';
  lapCountBadge.textContent    = '0 Laps';

  playIcon.style.display       = 'block';
  pauseIcon.style.display      = 'none';
  mainBtnText.textContent      = 'Start';
  startBtn.classList.remove('is-running');
  startBtn.disabled            = false;
  resetBtn.disabled            = true;
  lapBtn.disabled              = true;

  setStatus('● READY', '');
});

// =============================================
// LAP
// =============================================
lapBtn.addEventListener('click', () => {
  if (!isRunning) return;

  lapCount++;

  // Individual lap time (time since last lap)
  const lapDuration = elapsedTime - lastLapTime;
  lastLapTime = elapsedTime;

  lapTimes.push({
    total: elapsedTime,
    lap:   lapDuration,
    num:   lapCount
  });

  // Show lap section
  lapContainer.style.display = 'block';
  lapCountBadge.textContent  = `${lapCount} Lap${lapCount > 1 ? 's' : ''}`;

  // Rebuild the lap list with best/worst highlights
  renderLaps();
});

// =============================================
// RENDER ALL LAPS (to update best/worst)
// =============================================
function renderLaps() {
  lapList.innerHTML = '';

  // Find best & worst lap durations
  const durations = lapTimes.map(l => l.lap);
  const best  = Math.min(...durations);
  const worst = Math.max(...durations);

  // Show newest first
  [...lapTimes].reverse().forEach(entry => {
    const isBest  = durations.length > 1 && entry.lap === best;
    const isWorst = durations.length > 1 && entry.lap === worst;

    const li = document.createElement('li');
    if (isBest)  li.classList.add('best-lap');
    if (isWorst) li.classList.add('worst-lap');

    let tagHTML = '<span class="l-tag"></span>';
    if (isBest)  tagHTML = '<span class="l-tag tag-best">BEST</span>';
    if (isWorst) tagHTML = '<span class="l-tag tag-worst">SLOW</span>';

    li.innerHTML = `
      <span class="l-num">#${entry.num}</span>
      <span class="l-time">${formatTime(entry.lap)}</span>
      <span class="l-total">${formatTime(entry.total)}</span>
      ${tagHTML}
    `;

    lapList.appendChild(li);
  });
}

// =============================================
// CLEAR ALL LAPS
// =============================================
clearBtn.addEventListener('click', () => {
  lapCount     = 0;
  lapTimes     = [];
  lastLapTime  = elapsedTime; // so next lap is from current point
  lapList.innerHTML          = '';
  lapContainer.style.display = 'none';
  lapCountBadge.textContent  = '0 Laps';
});

// Init ring offset
ringProgress.style.strokeDasharray  = CIRCUMFERENCE;
ringProgress.style.strokeDashoffset = CIRCUMFERENCE;