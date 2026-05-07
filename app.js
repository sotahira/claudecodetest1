(() => {
  const clockEl    = document.getElementById('clock');
  const alarmInput = document.getElementById('alarmTime');
  const labelInput = document.getElementById('alarmLabel');
  const addBtn     = document.getElementById('addBtn');
  const listEl     = document.getElementById('alarmList');
  const emptyMsg   = document.getElementById('emptyMsg');
  const modal      = document.getElementById('modal');
  const modalLabel = document.getElementById('modalLabel');
  const modalTime  = document.getElementById('modalTime');
  const stopBtn    = document.getElementById('stopBtn');

  let alarms = loadAlarms();
  let audioCtx = null;
  let alarmNodes = [];
  let firingId = null;

  renderList();
  tick();
  setInterval(tick, 500);

  addBtn.addEventListener('click', addAlarm);
  stopBtn.addEventListener('click', stopAlarm);

  alarmInput.addEventListener('keydown', e => { if (e.key === 'Enter') addAlarm(); });
  labelInput.addEventListener('keydown', e => { if (e.key === 'Enter') addAlarm(); });

  function tick() {
    const now = new Date();
    const hh  = String(now.getHours()).padStart(2, '0');
    const mm  = String(now.getMinutes()).padStart(2, '0');
    const ss  = String(now.getSeconds()).padStart(2, '0');
    clockEl.textContent = `${hh}:${mm}:${ss}`;

    if (now.getSeconds() === 0) checkAlarms(hh, mm);
  }

  function checkAlarms(hh, mm) {
    const currentTime = `${hh}:${mm}`;
    alarms.forEach(alarm => {
      if (alarm.enabled && alarm.time === currentTime && alarm.id !== firingId) {
        fireAlarm(alarm);
      }
    });
  }

  function fireAlarm(alarm) {
    firingId = alarm.id;
    modalLabel.textContent = alarm.label || 'アラーム！';
    modalTime.textContent  = alarm.time;
    modal.classList.remove('hidden');
    startBeep();
  }

  function stopAlarm() {
    modal.classList.add('hidden');
    stopBeep();
    firingId = null;
  }

  function addAlarm() {
    const time = alarmInput.value;
    if (!time) {
      alarmInput.focus();
      return;
    }
    const label = labelInput.value.trim();
    const alarm = { id: Date.now(), time, label, enabled: true };
    alarms.push(alarm);
    alarms.sort((a, b) => a.time.localeCompare(b.time));
    saveAlarms();
    renderList();
    labelInput.value = '';
    alarmInput.focus();
  }

  function toggleAlarm(id) {
    const alarm = alarms.find(a => a.id === id);
    if (alarm) alarm.enabled = !alarm.enabled;
    saveAlarms();
    renderList();
  }

  function deleteAlarm(id) {
    alarms = alarms.filter(a => a.id !== id);
    saveAlarms();
    renderList();
  }

  function renderList() {
    listEl.innerHTML = '';
    emptyMsg.style.display = alarms.length === 0 ? 'block' : 'none';

    alarms.forEach(alarm => {
      const li = document.createElement('li');
      li.className = `alarm-item${alarm.enabled ? '' : ' disabled'}`;

      li.innerHTML = `
        <div class="alarm-info">
          <span class="alarm-time-display">${alarm.time}</span>
          ${alarm.label ? `<span class="alarm-label-display">${escHtml(alarm.label)}</span>` : ''}
        </div>
        <div class="alarm-controls">
          <label class="toggle">
            <input type="checkbox" ${alarm.enabled ? 'checked' : ''} />
            <span class="slider"></span>
          </label>
          <button class="delete-btn" title="削除">✕</button>
        </div>
      `;

      li.querySelector('input[type="checkbox"]').addEventListener('change', () => toggleAlarm(alarm.id));
      li.querySelector('.delete-btn').addEventListener('click', () => deleteAlarm(alarm.id));

      listEl.appendChild(li);
    });
  }

  // Web Audio API でビープ音を生成
  function startBeep() {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();

    function beep() {
      const osc  = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, audioCtx.currentTime);
      osc.frequency.setValueAtTime(660, audioCtx.currentTime + 0.15);

      gain.gain.setValueAtTime(0.6, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.4);

      osc.start(audioCtx.currentTime);
      osc.stop(audioCtx.currentTime + 0.4);
      alarmNodes.push(osc);
    }

    beep();
    const interval = setInterval(() => {
      if (!audioCtx) { clearInterval(interval); return; }
      beep();
    }, 600);
    alarmNodes.push({ stop: () => clearInterval(interval) });
  }

  function stopBeep() {
    if (audioCtx) {
      audioCtx.close();
      audioCtx = null;
    }
    alarmNodes = [];
  }

  function saveAlarms() {
    localStorage.setItem('alarms', JSON.stringify(alarms));
  }

  function loadAlarms() {
    try {
      return JSON.parse(localStorage.getItem('alarms')) || [];
    } catch {
      return [];
    }
  }

  function escHtml(str) {
    return str.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }
})();
