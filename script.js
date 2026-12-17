(function () {
  const STORAGE_KEY_CONFIG = "emerald_engagement_config_v2";
  const STORAGE_KEY_PHOTOS = "emerald_engagement_photos_v1";
  const STORAGE_KEY_RSVPS = "emerald_engagement_rsvps_v1";
  const baseConfig = structuredClone(window.INVITE_CONFIG || {});

  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  let currentConfig = { ...baseConfig, ...loadJson(STORAGE_KEY_CONFIG, {}) };
  let customPhotos = loadJson(STORAGE_KEY_PHOTOS, {});

  function toGoogleCalDate(isoStr) {
    const d = new Date(isoStr);
    if (!Number.isFinite(d.getTime())) return "";
    return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  }

  function renderTextFields(cfg) {
    document.title = `${cfg.firstName} & ${cfg.secondName} | Engagement Invitation`;

    document.querySelectorAll("[data-field]").forEach((el) => {
      const key = el.getAttribute("data-field");
      if (key && cfg[key] !== undefined) {
        el.textContent = cfg[key];
      }
    });

    const mapsLink = document.getElementById("maps-link");
    if (mapsLink) mapsLink.href = cfg.mapsUrl || "#";

    const mapsEmbed = document.getElementById("maps-embed");
    if (mapsEmbed && cfg.mapsEmbedUrl) {
      mapsEmbed.src = cfg.mapsEmbedUrl;
    }

    const gcalLink = document.getElementById("gcal-link");
    if (gcalLink) {
      const start = toGoogleCalDate(cfg.eventDateISO);
      const end = toGoogleCalDate(cfg.eventEndISO || cfg.eventDateISO);
      const title = encodeURIComponent(`${cfg.firstName} & ${cfg.secondName} - ${cfg.eventHeading}`);
      const details = encodeURIComponent(cfg.heroMessage || "");
      const location = encodeURIComponent((cfg.venueAddressLines || []).join(", "));
      gcalLink.href = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${start}/${end}&details=${details}&location=${location}`;
    }

    const addressContainer = document.getElementById("venue-address-lines");
    if (addressContainer && Array.isArray(cfg.venueAddressLines)) {
      addressContainer.replaceChildren();
      cfg.venueAddressLines.forEach((line) => {
        const p = document.createElement("p");
        p.textContent = line;
        addressContainer.appendChild(p);
      });
    }
  }

  function applyImageSlot(imgEl, placeholderEl, src) {
    if (!imgEl || !placeholderEl) return;
    if (!src) {
      imgEl.hidden = true;
      placeholderEl.hidden = false;
      return;
    }
    imgEl.onload = () => {
      imgEl.hidden = false;
      placeholderEl.hidden = true;
    };
    imgEl.onerror = () => {
      imgEl.hidden = true;
      placeholderEl.hidden = false;
    };
    imgEl.src = src;
  }

  function renderImages(cfg) {
    const imgs = cfg.galleryImages || {};
    const mainSrc = customPhotos.main || imgs.main;
    const col1Src = customPhotos.collage1 || imgs.collage1;
    const col2Src = customPhotos.collage2 || imgs.collage2;

    applyImageSlot(document.getElementById("cover-photo"), document.getElementById("cover-fallback"), mainSrc);
    applyImageSlot(document.getElementById("gallery-img-main"), document.getElementById("placeholder-main"), mainSrc);
    applyImageSlot(document.getElementById("gallery-img-1"), document.getElementById("placeholder-1"), col1Src);
    applyImageSlot(document.getElementById("gallery-img-2"), document.getElementById("placeholder-2"), col2Src);
  }

  function updateCountdown() {
    const targetMs = new Date(currentConfig.eventDateISO).getTime();
    const dEl = document.getElementById("cd-days");
    const hEl = document.getElementById("cd-hours");
    const mEl = document.getElementById("cd-mins");
    const sEl = document.getElementById("cd-secs");
    if (!Number.isFinite(targetMs) || !dEl) return;

    const diff = Math.max(0, targetMs - Date.now());
    const totalSecs = Math.floor(diff / 1000);
    dEl.textContent = String(Math.floor(totalSecs / 86400)).padStart(2, "0");
    hEl.textContent = String(Math.floor((totalSecs % 86400) / 3600)).padStart(2, "0");
    mEl.textContent = String(Math.floor((totalSecs % 3600) / 60)).padStart(2, "0");
    sEl.textContent = String(totalSecs % 60).padStart(2, "0");
  }

  function setupScratchCard() {
    const canvas = document.getElementById("scratchCanvas");
    const card = document.getElementById("scratch-card");
    if (!canvas || !card) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    function paintOverlay() {
      const rect = card.getBoundingClientRect();
      const width = Math.max(280, Math.round(rect.width));
      const height = Math.max(160, Math.round(rect.height));
      canvas.width = width;
      canvas.height = height;

      ctx.globalCompositeOperation = "source-over";
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, "#9d7432");
      grad.addColorStop(0.5, "#f0d79a");
      grad.addColorStop(1, "#b4863f");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      ctx.strokeStyle = "rgba(11, 46, 34, 0.45)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(10, 10, width - 20, height - 20);

      ctx.fillStyle = "#0b2e22";
      ctx.font = '600 13px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText("SCRATCH TO REVEAL", width / 2, height / 2 - 4);
      ctx.font = 'italic 18px "Cormorant Garamond", serif';
      ctx.fillText("Our Special Date", width / 2, height / 2 + 20);
    }

    let isScratching = false;

    function scratchAt(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      const x = ((clientX - rect.left) / rect.width) * canvas.width;
      const y = ((clientY - rect.top) / rect.height) * canvas.height;
      ctx.globalCompositeOperation = "destination-out";
      ctx.beginPath();
      ctx.arc(x, y, 22, 0, Math.PI * 2);
      ctx.fill();
    }

    canvas.addEventListener("pointerdown", (e) => {
      isScratching = true;
      canvas.setPointerCapture(e.pointerId);
      scratchAt(e.clientX, e.clientY);
    });

    canvas.addEventListener("pointermove", (e) => {
      if (!isScratching) return;
      scratchAt(e.clientX, e.clientY);
    });

    const stopScratch = () => {
      isScratching = false;
    };
    canvas.addEventListener("pointerup", stopScratch);
    canvas.addEventListener("pointercancel", stopScratch);

    const resetBtn = document.getElementById("reset-scratch-btn");
    if (resetBtn) resetBtn.addEventListener("click", paintOverlay);

    paintOverlay();
  }

  function createMusicController() {
    const toggleBtn = document.getElementById("music-toggle-btn");
    let isPlaying = false;
    let audioEl = null;
    let customAudioUrl = "";
    let audioCtx = null;
    let masterGain = null;
    let dryBus = null;
    let wetBus = null;
    let synthTimer = null;
    let stepIndex = 0;

    let ytPlayer = null;
    let ytReady = false;
    let ytFailed = false;
    let ytCurrentId = "";

    function extractYouTubeId(input) {
      if (!input) return "";
      const trimmed = String(input).trim();
      if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
      const match = trimmed.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/);
      return match ? match[1] : "";
    }

    function loadYouTubePlayer(videoId) {
      if (!videoId || !window.location.protocol.startsWith("http")) {
        return false;
      }

      let holder = document.getElementById("yt-music-player");
      if (!holder) {
        holder = document.createElement("div");
        holder.id = "yt-music-player";
        holder.style.cssText = "position:fixed;left:-9999px;top:-9999px;width:1px;height:1px;opacity:0;pointer-events:none;";
        document.body.appendChild(holder);
      }

      function createPlayer() {
        if (ytPlayer && ytCurrentId === videoId && ytReady) {
          if (isPlaying) {
            ytPlayer.unMute();
            ytPlayer.setVolume(55);
            ytPlayer.playVideo();
          }
          return;
        }
        if (ytPlayer && typeof ytPlayer.loadVideoById === "function") {
          ytCurrentId = videoId;
          ytPlayer.loadVideoById(videoId);
          return;
        }

        ytCurrentId = videoId;
        ytPlayer = new window.YT.Player("yt-music-player", {
          height: "1",
          width: "1",
          videoId,
          playerVars: {
            autoplay: 1,
            loop: 1,
            playlist: videoId,
            controls: 0,
            disablekb: 1,
            fs: 0,
            modestbranding: 1,
            playsinline: 1
          },
          events: {
            onReady: (event) => {
              ytReady = true;
              if (isPlaying) {
                event.target.unMute();
                event.target.setVolume(55);
                event.target.playVideo();
              }
            },
            onError: () => {
              ytFailed = true;
              if (isPlaying && !synthTimer) {
                startSynth();
              }
            }
          }
        });
      }

      if (window.YT && window.YT.Player) {
        createPlayer();
        return true;
      }

      window.onYouTubeIframeAPIReady = () => {
        createPlayer();
      };

      if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
        const tag = document.createElement("script");
        tag.src = "https://www.youtube.com/iframe_api";
        tag.onerror = () => {
          ytFailed = true;
          if (isPlaying && !synthTimer) {
            startSynth();
          }
        };
        document.head.appendChild(tag);
      }
      return true;
    }

    function updateLabel() {
      if (!toggleBtn) return;
      toggleBtn.textContent = isPlaying ? "\u266B Music: ON" : "\u266B Music: OFF";
    }

    function ensureAudioGraph() {
      const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextCtor) return false;
      if (!audioCtx) {
        audioCtx = new AudioContextCtor();
        masterGain = audioCtx.createGain();
        masterGain.gain.value = 0.72;

        const comp = audioCtx.createDynamicsCompressor();
        comp.threshold.value = -16;
        comp.ratio.value = 3;
        masterGain.connect(comp);
        comp.connect(audioCtx.destination);

        dryBus = audioCtx.createGain();
        dryBus.gain.value = 0.78;
        dryBus.connect(masterGain);

        wetBus = audioCtx.createGain();
        wetBus.gain.value = 0.36;

        const delayL = audioCtx.createDelay(1.0);
        delayL.delayTime.value = 0.28;
        const delayR = audioCtx.createDelay(1.0);
        delayR.delayTime.value = 0.41;

        const dampL = audioCtx.createBiquadFilter();
        dampL.type = "lowpass";
        dampL.frequency.value = 1450;
        const dampR = audioCtx.createBiquadFilter();
        dampR.type = "lowpass";
        dampR.frequency.value = 1250;

        const fbL = audioCtx.createGain();
        fbL.gain.value = 0.32;
        const fbR = audioCtx.createGain();
        fbR.gain.value = 0.3;

        wetBus.connect(delayL);
        wetBus.connect(delayR);
        delayL.connect(dampL);
        dampL.connect(fbL);
        fbL.connect(delayR);
        delayR.connect(dampR);
        dampR.connect(fbR);
        fbR.connect(delayL);

        dampL.connect(masterGain);
        dampR.connect(masterGain);
      }
      if (audioCtx.state === "suspended") {
        audioCtx.resume();
      }
      return true;
    }

    function playFeltPluck(freq, startTime, duration, level, cutoff) {
      if (!audioCtx || !dryBus || !wetBus) return;
      const osc1 = audioCtx.createOscillator();
      const osc2 = audioCtx.createOscillator();
      const filter = audioCtx.createBiquadFilter();
      const gain = audioCtx.createGain();

      osc1.type = "triangle";
      osc1.frequency.setValueAtTime(freq, startTime);
      osc2.type = "sine";
      osc2.frequency.setValueAtTime(freq * 2, startTime);

      const subGain = audioCtx.createGain();
      subGain.gain.value = 0.22;

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(cutoff || 1900, startTime);
      filter.frequency.exponentialRampToValueAtTime(520, startTime + duration);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(level, startTime + 0.024);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc1.connect(filter);
      osc2.connect(subGain);
      subGain.connect(filter);
      filter.connect(gain);
      gain.connect(dryBus);
      gain.connect(wetBus);

      osc1.start(startTime);
      osc2.start(startTime);
      osc1.stop(startTime + duration + 0.05);
      osc2.stop(startTime + duration + 0.05);
    }

    function playWarmPad(freqs, startTime, duration, level) {
      if (!audioCtx || !dryBus || !wetBus) return;
      const filter = audioCtx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 720;

      const gain = audioCtx.createGain();
      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(level, startTime + 0.85);
      gain.gain.setValueAtTime(level * 0.9, startTime + duration - 0.9);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      filter.connect(gain);
      gain.connect(dryBus);
      gain.connect(wetBus);

      freqs.forEach((f, i) => {
        const osc = audioCtx.createOscillator();
        osc.type = i % 2 === 0 ? "sine" : "triangle";
        osc.frequency.setValueAtTime(f, startTime);
        osc.detune.value = i % 2 === 0 ? -4 : 4;
        osc.connect(filter);
        osc.start(startTime);
        osc.stop(startTime + duration + 0.06);
      });
    }

    function playBansuriNote(freq, startTime, duration, level) {
      if (!audioCtx || !dryBus || !wetBus) return;
      const osc = audioCtx.createOscillator();
      const vib = audioCtx.createOscillator();
      const vibGain = audioCtx.createGain();
      const filter = audioCtx.createBiquadFilter();
      const gain = audioCtx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq * 0.97, startTime);
      osc.frequency.exponentialRampToValueAtTime(freq, startTime + 0.11);

      vib.type = "sine";
      vib.frequency.value = 4.6;
      vibGain.gain.value = 2.8;
      vib.connect(vibGain);
      vibGain.connect(osc.frequency);

      filter.type = "lowpass";
      filter.frequency.value = 1650;

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(level, startTime + 0.18);
      gain.gain.setValueAtTime(level * 0.85, startTime + duration * 0.65);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(dryBus);
      gain.connect(wetBus);

      vib.start(startTime);
      osc.start(startTime);
      vib.stop(startTime + duration + 0.05);
      osc.stop(startTime + duration + 0.05);
    }

    function playVeenaNote(freq, startTime, duration, level) {
      if (!audioCtx || !dryBus || !wetBus) return;
      const oscMain = audioCtx.createOscillator();
      const oscHarm = audioCtx.createOscillator();
      const gamaka = audioCtx.createOscillator();
      const gamakaGain = audioCtx.createGain();
      const filter = audioCtx.createBiquadFilter();
      const harmGain = audioCtx.createGain();
      const gain = audioCtx.createGain();

      oscMain.type = "sawtooth";
      oscMain.frequency.setValueAtTime(freq * 0.96, startTime);
      oscMain.frequency.exponentialRampToValueAtTime(freq, startTime + 0.075);

      oscHarm.type = "triangle";
      oscHarm.frequency.setValueAtTime(freq * 2, startTime);
      harmGain.gain.value = 0.25;

      gamaka.type = "sine";
      gamaka.frequency.value = 5.2;
      gamakaGain.gain.value = 3.2;
      gamaka.connect(gamakaGain);
      gamakaGain.connect(oscMain.frequency);

      filter.type = "lowpass";
      filter.Q.value = 2.4;
      filter.frequency.setValueAtTime(2400, startTime);
      filter.frequency.exponentialRampToValueAtTime(720, startTime + duration);

      gain.gain.setValueAtTime(0.0001, startTime);
      gain.gain.linearRampToValueAtTime(level, startTime + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      oscMain.connect(filter);
      oscHarm.connect(harmGain);
      harmGain.connect(filter);
      filter.connect(gain);
      gain.connect(dryBus);
      gain.connect(wetBus);

      gamaka.start(startTime);
      oscMain.start(startTime);
      oscHarm.start(startTime);
      gamaka.stop(startTime + duration + 0.05);
      oscMain.stop(startTime + duration + 0.05);
      oscHarm.stop(startTime + duration + 0.05);
    }

    function playManjiraBell(startTime, level) {
      if (!audioCtx || !dryBus || !wetBus) return;
      [2093.0, 2637.02].forEach((f, idx) => {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(f, startTime);
        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.linearRampToValueAtTime(level * (idx === 0 ? 1 : 0.5), startTime + 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.9);
        osc.connect(gain);
        gain.connect(dryBus);
        gain.connect(wetBus);
        osc.start(startTime);
        osc.stop(startTime + 0.95);
      });
    }

    function startSynth() {
      if (!ensureAudioGraph()) return;
      stopSynth();
      stepIndex = 0;

      // "Seetha Kalyana Vaibhogame" instrumental in Raga Kurinji / Shankarabharanam (C Major)
      // 16 half-beat steps per bar (~290ms each) with held notes marked as 0
      const tempoMs = 290;
      const bars = [
        {
          // See-tha Kal-ya-na Vai-bho-ga-me
          pad: [130.81, 196.0, 261.63],
          arp: [261.63, 0, 329.63, 0, 392.0, 0, 329.63, 0, 261.63, 0, 329.63, 0, 392.0, 0, 293.66, 0],
          mel: [329.63, 0, 349.23, 392.0, 392.0, 0, 0, 0, 440.0, 392.0, 349.23, 329.63, 293.66, 0, 261.63, 0]
        },
        {
          // Ra-ma Kal-ya-na Vai-bho-ga-me
          pad: [130.81, 196.0, 261.63],
          arp: [261.63, 0, 392.0, 0, 523.25, 0, 392.0, 0, 293.66, 0, 392.0, 0, 440.0, 0, 392.0, 0],
          mel: [392.0, 0, 440.0, 493.88, 523.25, 0, 0, 0, 493.88, 440.0, 392.0, 349.23, 329.63, 293.66, 261.63, 0]
        },
        {
          // Devotional bridge
          pad: [174.61, 220.0, 261.63],
          arp: [174.61, 0, 261.63, 0, 349.23, 0, 440.0, 0, 392.0, 0, 329.63, 0, 293.66, 0, 261.63, 0],
          mel: [329.63, 0, 392.0, 0, 440.0, 0, 392.0, 0, 349.23, 329.63, 293.66, 0, 329.63, 0, 261.63, 0]
        },
        {
          // Gentle Vai-bho-ga-me resolution
          pad: [196.0, 246.94, 261.63],
          arp: [196.0, 0, 293.66, 0, 392.0, 0, 349.23, 0, 329.63, 0, 293.66, 0, 261.63, 0, 261.63, 0],
          mel: [392.0, 0, 349.23, 329.63, 293.66, 0, 261.63, 0, 293.66, 0, 329.63, 0, 261.63, 0, 0, 0]
        }
      ];

      const barLen = bars[0].mel.length;

      function tick() {
        if (!isPlaying || !audioCtx) return;
        const now = audioCtx.currentTime + 0.03;
        const chordIdx = Math.floor(stepIndex / barLen) % bars.length;
        const beat = stepIndex % barLen;
        const bar = bars[chordIdx];

        if (beat === 0) {
          playWarmPad(bar.pad, now, (tempoMs * barLen) / 1000 + 0.45, 0.055);
        }

        if (beat === 0 || beat === 8) {
          playManjiraBell(now, 0.016);
        }

        const arpNote = bar.arp[beat];
        if (arpNote) {
          playFeltPluck(arpNote, now, 1.85, 0.046, 1700);
        }

        const melNote = bar.mel[beat];
        if (melNote) {
          playVeenaNote(melNote, now, 1.4, 0.068);
          if (beat % 4 === 0) {
            playBansuriNote(melNote, now + 0.04, 1.35, 0.032);
          }
        }

        stepIndex += 1;
      }

      tick();
      synthTimer = setInterval(tick, tempoMs);
    }

    function stopSynth() {
      if (synthTimer) {
        clearInterval(synthTimer);
        synthTimer = null;
      }
    }

    async function start() {
      if (isPlaying) {
        if (audioCtx && audioCtx.state === "suspended") {
          audioCtx.resume();
        }
        if (ytPlayer && ytReady && typeof ytPlayer.playVideo === "function") {
          ytPlayer.unMute();
          ytPlayer.playVideo();
        }
        return;
      }
      isPlaying = true;
      updateLabel();

      const source = customAudioUrl || currentConfig.musicSrc;
      if (source) {
        try {
          if (!audioEl || audioEl.dataset.srcKey !== source) {
            if (audioEl) audioEl.pause();
            audioEl = new Audio(source);
            audioEl.dataset.srcKey = source;
            audioEl.loop = true;
            audioEl.volume = 0.55;
          }
          await audioEl.play();
          return;
        } catch (err) {
          if (err && err.name === "NotAllowedError") {
            isPlaying = false;
            updateLabel();
            return;
          }
          // Fall back if custom audio file is missing or unplayable
        }
      }

      const ytId = extractYouTubeId(currentConfig.youtubeVideoId);
      if (ytId && !ytFailed && loadYouTubePlayer(ytId)) {
        return;
      }

      startSynth();
    }

    function stop() {
      isPlaying = false;
      updateLabel();
      if (audioEl) audioEl.pause();
      if (ytPlayer && ytReady && typeof ytPlayer.pauseVideo === "function") {
        ytPlayer.pauseVideo();
      }
      stopSynth();
    }

    function refresh() {
      ytFailed = false;
      updateLabel();
      if (isPlaying) {
        stop();
        start();
      }
    }

    function setCustomAudio(url) {
      customAudioUrl = url;
      refresh();
    }

    if (toggleBtn) {
      toggleBtn.addEventListener("click", () => {
        if (isPlaying) stop();
        else start();
      });
    }

    updateLabel();
    return { start, stop, refresh, setCustomAudio };
  }

  function initShare() {
    const shareBtn = document.getElementById("share-invite-btn");
    const toast = document.getElementById("share-toast");
    if (!shareBtn || !toast) return;

    shareBtn.addEventListener("click", async () => {
      const summary = [
        `${currentConfig.firstName} & ${currentConfig.secondName} — ${currentConfig.eventHeading}`,
        `${currentConfig.eventDateDisplay} · ${currentConfig.eventTimeDisplay}`,
        `${currentConfig.eventVenueShort}`,
        currentConfig.mapsUrl
      ].join("\n");

      try {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(summary);
        }
      } catch {
        // Optional clipboard
      }

      toast.hidden = false;
      toast.textContent = "Invitation details copied. Share them with your friends and family.";
    });
  }

  function renderWishes() {
    const list = document.getElementById("wishes-list");
    const entries = loadJson(STORAGE_KEY_RSVPS, []);
    if (!list) return;

    if (entries.length === 0) {
      list.hidden = true;
      return;
    }

    list.hidden = false;
    list.replaceChildren();
    entries
      .slice()
      .reverse()
      .forEach((entry) => {
        const li = document.createElement("li");
        li.className = "wish-item";
        const meta = document.createElement("div");
        meta.className = "wish-meta";
        meta.textContent = `${entry.guestName} · ${entry.attendance}`;
        const msg = document.createElement("div");
        msg.textContent = entry.message || "Sending warmest wishes!";
        li.append(meta, msg);
        list.appendChild(li);
      });
  }

  function initRsvp() {
    const form = document.getElementById("rsvp-form");
    const status = document.getElementById("rsvp-status");
    if (!form || !status) return;

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const entry = {
        guestName: String(fd.get("guestName") || "").trim(),
        attendance: String(fd.get("attendance") || "Joyfully Accepts"),
        message: String(fd.get("message") || "").trim()
      };
      const entries = loadJson(STORAGE_KEY_RSVPS, []);
      entries.push(entry);
      localStorage.setItem(STORAGE_KEY_RSVPS, JSON.stringify(entries));
      status.hidden = false;
      status.textContent = `Thank you, ${entry.guestName}! Your wishes have been saved in this preview.`;
      form.reset();
      renderWishes();
    });
  }

  function initCustomizer() {
    const openBtn = document.getElementById("open-customizer");
    const closeBtn = document.getElementById("close-customizer");
    const drawer = document.getElementById("customizer-drawer");
    const form = document.getElementById("customizer-form");
    const downloadBtn = document.getElementById("download-config-btn");
    const resetBtn = document.getElementById("reset-config-btn");
    if (!openBtn || !closeBtn || !drawer || !form) return;

    function populate() {
      Array.from(form.elements).forEach((el) => {
        if (!el.name) return;
        if (el.name === "eventDateLocal") {
          el.value = (currentConfig.eventDateISO || "").slice(0, 16);
        } else if (el.name === "venueAddressText") {
          el.value = (currentConfig.venueAddressLines || []).join("\n");
        } else if (currentConfig[el.name] !== undefined) {
          el.value = currentConfig[el.name];
        }
      });
    }

    function setOpen(open) {
      drawer.classList.toggle("open", open);
      drawer.setAttribute("aria-hidden", String(!open));
      openBtn.setAttribute("aria-expanded", String(open));
    }

    openBtn.addEventListener("click", () => {
      populate();
      setOpen(true);
    });
    closeBtn.addEventListener("click", () => setOpen(false));

    form.addEventListener("input", (e) => {
      if (e.target.type === "file") return;
      const updated = { ...currentConfig };
      Array.from(form.elements).forEach((el) => {
        if (!el.name || el.type === "file") return;
        if (el.name === "eventDateLocal") {
          if (el.value) updated.eventDateISO = el.value;
        } else if (el.name === "venueAddressText") {
          updated.venueAddressLines = el.value.split(/\r?\n/).filter(Boolean);
        } else {
          updated[el.name] = el.value;
        }
      });
      currentConfig = updated;
      localStorage.setItem(STORAGE_KEY_CONFIG, JSON.stringify(currentConfig));
      renderTextFields(currentConfig);
      updateCountdown();
      if (e.target.name === "youtubeVideoId") {
        music.refresh();
      }
    });

    const customMusicInput = document.getElementById("custom-music-file");
    if (customMusicInput) {
      customMusicInput.addEventListener("change", () => {
        const file = customMusicInput.files && customMusicInput.files[0];
        if (!file) return;
        const audioUrl = URL.createObjectURL(file);
        music.setCustomAudio(audioUrl);
      });
    }

    form.querySelectorAll('input[type="file"][data-photo-slot]').forEach((input) => {
      input.addEventListener("change", () => {
        const file = input.files && input.files[0];
        const slot = input.getAttribute("data-photo-slot");
        if (!file || !slot) return;
        const reader = new FileReader();
        reader.onload = () => {
          customPhotos[slot] = String(reader.result || "");
          try {
            localStorage.setItem(STORAGE_KEY_PHOTOS, JSON.stringify(customPhotos));
          } catch {
            // Live preview still works
          }
          renderImages(currentConfig);
        };
        reader.readAsDataURL(file);
      });
    });

    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        localStorage.removeItem(STORAGE_KEY_CONFIG);
        localStorage.removeItem(STORAGE_KEY_PHOTOS);
        currentConfig = structuredClone(baseConfig);
        customPhotos = {};
        populate();
        renderTextFields(currentConfig);
        renderImages(currentConfig);
        updateCountdown();
      });
    }

    if (downloadBtn) {
      downloadBtn.addEventListener("click", () => {
        const body = `window.INVITE_CONFIG = ${JSON.stringify(currentConfig, null, 2)};\n`;
        const blob = new Blob([body], { type: "application/javascript" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "config.js";
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      });
    }
  }

  const music = createMusicController();
  if (document.getElementById("scratchCanvas")) {
    setupScratchCard();
  }

  const params = new URLSearchParams(window.location.search);
  if (params.get("music") === "1" && document.getElementById("music-toggle-btn")) {
    music.start();
    const resumeOnFirstTap = (event) => {
      if (event.target && event.target.closest("#music-toggle-btn")) return;
      music.start();
    };
    window.addEventListener("pointerdown", resumeOnFirstTap, { once: true });
  }

  renderTextFields(currentConfig);
  renderImages(currentConfig);
  updateCountdown();
  setInterval(updateCountdown, 1000);
  initShare();
  initRsvp();
  renderWishes();
  initCustomizer();
})();
