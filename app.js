const audio = document.getElementById('radioStream');
const playBtn = document.getElementById('playBtn');
const coverArt = document.getElementById('coverArt');
const statusText = document.getElementById('statusText');
const nowPlayingBox = document.getElementById('nowPlayingBox');
const canvas = document.getElementById('eqCanvas');
const ctx = canvas.getContext('2d');

if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
}

const baseHost = 'stream' + '.' + 'navakmusic' + '.' + 'ir';
const stationEn = 'navak_international';

const channelsConfig = {
    fa: {
        stream: 'https://' + baseHost + '/listen/radiomusic/radio.mp3',
        api: 'https://' + baseHost + '/api/nowplaying/radiomusic'
    },
    en: {
        stream: 'https://' + baseHost + '/listen/' + stationEn + '/radio.mp3',
        api: 'https://' + baseHost + '/api/nowplaying/' + stationEn
    }
};

audio.src = channelsConfig.fa.stream;

let isPlaying = false;
let currentLang = 'fa';
let currentChannel = 'fa';
let metadataTimer = null;

const texts = {
    fa: {
        dir: 'rtl',
        live: 'پخش زنده',
        ready: 'آماده پخش',
        connecting: 'در حال اتصال به سرور...',
        playing: 'در حال پخش زنده',
        stopped: 'متوقف شد',
        error: 'خطا در اتصال به استریم',
        chFa: 'موزیک فارسی',
        chEn: 'موزیک خارجی',
        message: 'رادیو نواک ، همراه لحظه‌های ناب شما',
        footer: 'طراحی و توسعه توسط <span>MiVa</span> • تمامی حقوق محفوظ است © 2026',
        btnLabel: 'EN',
        installBtn: '📲 دریافت اپ'
    },
    en: {
        dir: 'ltr',
        live: 'ON AIR',
        ready: 'Ready to Play',
        connecting: 'Connecting to stream...',
        playing: 'Live Streaming',
        stopped: 'Paused',
        error: 'Stream Connection Error',
        chFa: 'Persian',
        chEn: 'International',
        message: 'Navak Radio, Your Pure Music Companion',
        footer: 'Crafted by <span>MiVa</span> • All Rights Reserved © 2026',
        btnLabel: 'فا',
        installBtn: '📲 Get App'
    }
};

function updateTexts() {
    const t = texts[currentLang];
    document.documentElement.dir = t.dir;
    document.documentElement.lang = currentLang;

    document.getElementById('liveText').innerText = t.live;
    document.getElementById('btnFa').innerText = (currentChannel === 'fa' ? '✓ ' : '') + t.chFa;
    document.getElementById('btnEn').innerText = (currentChannel === 'en' ? '✓ ' : '') + t.chEn;
    document.getElementById('shortMessage').innerText = t.message;
    document.getElementById('footerText').innerHTML = t.footer;
    document.getElementById('langBtn').innerText = t.btnLabel;
    const instEl = document.getElementById('installBtn');
    if (instEl) instEl.innerText = t.installBtn;
    statusText.innerText = isPlaying ? t.playing : t.ready;
}

function toggleLanguage() {
    currentLang = currentLang === 'fa' ? 'en' : 'fa';
    updateTexts();
}

function switchChannel(channel) {
    if (currentChannel === channel) return;
    currentChannel = channel;

    document.getElementById('btnFa').classList.toggle('active', channel === 'fa');
    document.getElementById('btnEn').classList.toggle('active', channel === 'en');

    updateTexts();
    audio.src = channelsConfig[channel].stream;

    if (isPlaying) {
        statusText.innerText = texts[currentLang].connecting;
        audio.play().then(() => {
            statusText.innerText = texts[currentLang].playing;
            fetchNowPlaying();
        }).catch(() => {
            statusText.innerText = texts[currentLang].error;
        });
    }
}

async function fetchNowPlaying() {
    if (!isPlaying) return;
    try {
        const res = await fetch(channelsConfig[currentChannel].api);
        const data = await res.json();
        const song = data?.now_playing?.song;
        if (song && song.text) {
            const titleStr = `🎵 ${song.text}`;
            const t1 = document.getElementById('trackName1');
            const t2 = document.getElementById('trackName2');
            if (t1) t1.innerText = titleStr;
            if (t2) t2.innerText = titleStr;
            updateLockScreen(song.title || song.text, song.artist || 'Navak Radio');
        }
    } catch (e) {
        const t1 = document.getElementById('trackName1');
        const t2 = document.getElementById('trackName2');
        if (t1) t1.innerText = '🎵 Navak Radio - Live Broadcast';
        if (t2) t2.innerText = '🎵 Navak Radio - Live Broadcast';
    }
}

function refreshApp() {
    location.reload();
}

function drawEqualizer() {
    requestAnimationFrame(drawEqualizer);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const bars = 24;
    const barWidth = 5;
    const gap = 5;
    const startX = (canvas.width - (bars * (barWidth + gap))) / 2;

    for (let i = 0; i < bars; i++) {
        let height = 4;
        if (isPlaying) {
            const wave1 = Math.sin(Date.now() / 140 + i * 0.5);
            const wave2 = Math.cos(Date.now() / 90 + i * 0.8);
            height = 6 + Math.abs(wave1 * wave2) * 32;
        }

        const gradient = ctx.createLinearGradient(0, canvas.height - height, 0, canvas.height);
        gradient.addColorStop(0, '#fcf6ba');
        gradient.addColorStop(1, '#d4af37');

        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.roundRect(startX + i * (barWidth + gap), (canvas.height - height) / 2, barWidth, height, 3);
        ctx.fill();
    }
}

drawEqualizer();

function togglePlay() {
    const t = texts[currentLang];
    if (!isPlaying) {
        statusText.innerText = t.connecting;
        audio.play().then(() => {
            isPlaying = true;
            playBtn.innerText = "⏸";
            coverArt.classList.add('playing');
            nowPlayingBox.classList.add('visible');
            statusText.innerText = t.playing;
            fetchNowPlaying();
            metadataTimer = setInterval(fetchNowPlaying, 15000);
            updateLockScreen('Navak Radio - Live', 'Navak Radio');
        }).catch(() => {
            statusText.innerText = t.error;
        });
    } else {
        audio.pause();
        isPlaying = false;
        playBtn.innerText = "▶";
        coverArt.classList.remove('playing');
        nowPlayingBox.classList.remove('visible');
        statusText.innerText = t.stopped;
        if (metadataTimer) clearInterval(metadataTimer);
    }
}

function setVolume(val) {
    audio.volume = val;
}

function updateLockScreen(title, artist) {
    if ('mediaSession' in navigator) {
        navigator.mediaSession.metadata = new MediaMetadata({
            title: title,
            artist: artist,
            album: 'Navak Radio • Powered by MiVa'
        });
    }
}

let deferredPrompt;
window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
});

function openAppModal() {
    const isEn = currentLang === 'en';
    document.getElementById('modalTitle').innerText = isEn ? 'Get Navak Radio App' : 'دریافت اپلیکیشن رادیو نواک';
    document.getElementById('modalSub').innerText = isEn ? 'Choose your preferred version:' : 'نسخه مناسب دستگاه خود را انتخاب کنید:';
    document.getElementById('apkBtn').innerText = isEn ? '🤖 Download Android App (APK)' : '🤖 دانلود مستقیم نسخه اندروید (APK)';
    document.getElementById('pwaBtn').innerText = isEn ? '🍏 Install on iPhone / Browser (PWA)' : '🍏 نصب سریع روی آیفون و مرورگر (PWA)';
    document.getElementById('closeModalBtn').innerText = isEn ? 'Close' : 'بستن';
    document.getElementById('appModal').classList.add('open');
}

function closeAppModal(e, force) {
    if (force || e.target.id === 'appModal') {
        document.getElementById('appModal').classList.remove('open');
    }
}

function installPWA() {
    if (deferredPrompt) {
        deferredPrompt.prompt();
        deferredPrompt.userChoice.then(() => { deferredPrompt = null; });
    } else {
        const isEn = currentLang === 'en';
        const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
        if (isEn) {
            alert(isIOS ? 'Tap the Share button below and select "Add to Home Screen".' : 'Open browser menu (⋮) and select "Install App".');
        } else {
            alert(isIOS ? 'در پایین صفحه دکمه Share را بزنید و گزینه Add to Home Screen را انتخاب کنید.' : 'از منوی سه‌نقطه مرورگر گزینه «نصب برنامه / Install App» را بزنید.');
        }
    }
}
