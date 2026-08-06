(function () {
  const { formatTime, needsLeadingSpace, getButtonState } = window.NotepadUtils;

  // ---- Elements ----
  const startBtn = document.getElementById('startBtn');
  const stopBtn = document.getElementById('stopBtn');
  const deleteBtn = document.getElementById('deleteBtn');
  const copyBtn = document.getElementById('copyBtn');
  const downloadBtn = document.getElementById('downloadBtn');
  const statusText = document.getElementById('statusText');
  const reelCounter = document.getElementById('reelCounter');
  const transcript = document.getElementById('transcript');
  const stats = document.getElementById('stats');
  const toast = document.getElementById('toast');
  const unsupportedNotice = document.getElementById('unsupportedNotice');
  const themeToggle = document.getElementById('themeToggle');
  const canvas = document.getElementById('waveform');
  const ctx = canvas.getContext('2d');

  // ---- State ----
  // recognizing = true only after the browser confirms recognition has actually started (onstart fired).
  const state = {
    supported: !!(window.SpeechRecognition || window.webkitSpeechRecognition),
    recognizing: false,
    permissionDenied: false,
  };

  let recognition = null;
  let interimNode = null;
  let elapsedSeconds = 0;
  let timerInterval = null;
  let audioContext, analyser, source, dataArray, rafId, mediaStream;
  let userRequestedStop = false;

  // ---- Theme ----
  const savedTheme = 'light'; // no persistence across sessions by design (no localStorage in artifacts)
  document.documentElement.setAttribute('data-theme', savedTheme);
  themeToggle.addEventListener('change', () => {
    document.documentElement.setAttribute('data-theme', themeToggle.checked ? 'dark' : 'light');
  });

  // ---- Helpers ----
  function hasText() {
    return transcript.innerText.trim().length > 0;
  }

  function refreshButtons() {
    const s = getButtonState({
      supported: state.supported,
      recognizing: state.recognizing,
      hasText: hasText(),
      permissionDenied: state.permissionDenied,
    });
    startBtn.disabled = s.startDisabled;
    stopBtn.disabled = s.stopDisabled;
    deleteBtn.disabled = s.deleteDisabled;
    copyBtn.disabled = s.copyDisabled;
    downloadBtn.disabled = s.downloadDisabled;
  }

  function updateStats() {
    const text = transcript.innerText.trim();
    const words = text.length ? text.split(/\s+/).length : 0;
    const chars = text.length;
    stats.textContent = `${words} word${words === 1 ? '' : 's'} \u00b7 ${chars} character${chars === 1 ? '' : 's'}`;
    refreshButtons();
  }

  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add('show');
    setTimeout(() => toast.classList.remove('show'), 1800);
  }

  function setStatus(msg, kind) {
    statusText.textContent = msg;
    statusText.classList.remove('recording', 'error');
    if (kind) statusText.classList.add(kind);
  }

  // ---- Waveform ----
  function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * devicePixelRatio;
    canvas.height = rect.height * devicePixelRatio;
  }
  window.addEventListener('resize', resizeCanvas);

  function drawIdle() {
    resizeCanvas();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = 'rgba(168,121,46,0.35)';
    ctx.lineWidth = 2 * devicePixelRatio;
    ctx.beginPath();
    ctx.moveTo(0, canvas.height / 2);
    ctx.lineTo(canvas.width, canvas.height / 2);
    ctx.stroke();
  }
  drawIdle();

  function drawWave() {
    if (!analyser) return;
    analyser.getByteTimeDomainData(dataArray);
    resizeCanvas();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.lineWidth = 2 * devicePixelRatio;
    ctx.strokeStyle = '#B5482F';
    ctx.beginPath();
    const sliceWidth = canvas.width / dataArray.length;
    let x = 0;
    for (let i = 0; i < dataArray.length; i++) {
      const v = dataArray[i] / 128.0;
      const y = (v * canvas.height) / 2;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      x += sliceWidth;
    }
    ctx.stroke();
    rafId = requestAnimationFrame(drawWave);
  }

  async function startAudioVisualizer() {
    try {
      mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioContext = new (window.AudioContext || window.webkitAudioContext)();
      source = audioContext.createMediaStreamSource(mediaStream);
      analyser = audioContext.createAnalyser();
      analyser.fftSize = 1024;
      dataArray = new Uint8Array(analyser.frequencyBinCount);
      source.connect(analyser);
      drawWave();
    } catch (e) {
      // Visualizer is decorative; recognition can still work without it.
    }
  }

  function stopAudioVisualizer() {
    if (rafId) cancelAnimationFrame(rafId);
    if (mediaStream) mediaStream.getTracks().forEach((t) => t.stop());
    if (audioContext) audioContext.close();
    analyser = null;
    drawIdle();
  }

  // ---- Timer: only ever runs while state.recognizing is actually true ----
  function startTimer() {
    stopTimer(); // guard against double intervals
    timerInterval = setInterval(() => {
      elapsedSeconds += 1;
      reelCounter.textContent = formatTime(elapsedSeconds);
    }, 1000);
  }
  function stopTimer() {
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = null;
  }
  function resetTimerDisplay() {
    elapsedSeconds = 0;
    reelCounter.textContent = formatTime(0);
  }

  // ---- Transcript editing ----
  function insertFinalText(text) {
    if (!text) return;
    if (interimNode) { interimNode.remove(); interimNode = null; }
    const existing = transcript.innerText;
    const node = document.createTextNode((needsLeadingSpace(existing) ? ' ' : '') + text);
    transcript.appendChild(node);
    updateStats();
    const range = document.createRange();
    range.selectNodeContents(transcript);
    range.collapse(false);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  }

  function showInterim(text) {
    if (interimNode) interimNode.remove();
    if (!text) { interimNode = null; return; }
    interimNode = document.createElement('span');
    interimNode.className = 'interim';
    interimNode.textContent = (transcript.innerText.length ? ' ' : '') + text;
    transcript.appendChild(interimNode);
  }

  // ---- Recording lifecycle ----
  function setRecordingUI(isRecording) {
    state.recognizing = isRecording;
    reelCounter.classList.toggle('live', isRecording);
    refreshButtons();
  }

  function startRecording() {
    if (!state.supported) {
      unsupportedNotice.classList.add('show');
      setStatus('Dictation is not supported in this browser.', 'error');
      return;
    }
    if (state.recognizing) return; // guard against double-start

    state.permissionDenied = false;
    userRequestedStop = false;
    unsupportedNotice.classList.remove('show');

    const SpeechRecognitionAPI = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognition = new SpeechRecognitionAPI();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = navigator.language || 'en-US';

    setStatus('Connecting to microphone\u2026');

    recognition.onstart = () => {
      // Only now do we know the mic is actually live — start the reel and enable Stop.
      setRecordingUI(true);
      setStatus('Listening \u2014 speak naturally', 'recording');
      startTimer();
      startAudioVisualizer();
    };

    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          insertFinalText(result[0].transcript.trim());
        } else {
          interim += result[0].transcript;
        }
      }
      showInterim(interim.trim());
    };

    recognition.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        state.permissionDenied = true;
        setStatus('Microphone access is blocked \u2014 allow it in your browser to dictate.', 'error');
      } else if (event.error === 'no-speech') {
        // Benign: browser just didn't hear anything yet. Keep session alive.
        return;
      } else if (event.error === 'aborted') {
        // Expected when the user presses Stop; not an error worth surfacing.
        return;
      } else {
        setStatus(`Recognition error: ${event.error}`, 'error');
      }
      // Any real error means we are no longer reliably recording.
      userRequestedStop = true;
      finishRecording();
    };

    recognition.onend = () => {
      if (!userRequestedStop && state.recognizing) {
        // Browsers sometimes auto-stop after a pause; resume automatically
        // unless the user explicitly asked to stop or an error occurred.
        try {
          recognition.start();
          return;
        } catch (e) {
          // fall through to finish
        }
      }
      finishRecording();
    };

    try {
      recognition.start();
    } catch (e) {
      setStatus('Could not start recording. Try again.', 'error');
    }
  }

  function finishRecording() {
    if (interimNode) { interimNode.remove(); interimNode = null; }
    setRecordingUI(false);
    stopTimer();
    stopAudioVisualizer();
    if (!state.permissionDenied) {
      setStatus('Stopped. Press Start to dictate again.');
    }
  }

  function stopRecording() {
    userRequestedStop = true;
    if (recognition) {
      recognition.onend = null; // prevent auto-restart race
      try { recognition.stop(); } catch (e) {}
    }
    finishRecording();
  }

  // ---- Wire up controls ----
  startBtn.addEventListener('click', startRecording);
  stopBtn.addEventListener('click', stopRecording);

  deleteBtn.addEventListener('click', () => {
    if (!hasText()) return;
    if (confirm('Delete everything in the notepad? This cannot be undone.')) {
      transcript.innerHTML = '';
      resetTimerDisplay();
      updateStats();
      setStatus('Notepad cleared.');
    }
  });

  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(transcript.innerText);
      showToast('Copied to clipboard');
    } catch (e) {
      showToast('Could not copy \u2014 select and copy manually');
    }
  });

  downloadBtn.addEventListener('click', () => {
    const text = transcript.innerText;
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const ts = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
    a.href = url;
    a.download = `voice-note-${ts}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('Downloaded');
  });

  transcript.addEventListener('input', updateStats);

  // Stop cleanly if the page is being left mid-recording.
  window.addEventListener('beforeunload', () => {
    if (state.recognizing) stopRecording();
  });

  // ---- Initial state ----
  if (!state.supported) {
    unsupportedNotice.classList.add('show');
    setStatus('Dictation is not supported in this browser.', 'error');
  } else {
    setStatus('Press Start to begin dictating.');
  }
  resetTimerDisplay();
  updateStats();
})();
