const audio = document.getElementById('radioStream');
const playBtn = document.getElementById('playBtn');
const coverArt = document.getElementById('coverArt');
const statusText = document.getElementById('statusText');
const canvas = document.getElementById('eqCanvas');
const ctx = canvas.getContext('2d');

let isPlaying = false;
let currentLang = 'fa';

const texts = {
    fa: {
        dir: 'rtl',
        live: 'پخش زنده',
        ready: 'آماده پخش',
        connecting: 'در حال اتصال به سرور...',
        playing: 'در حال پخش زنده',
        stopped: 'متوقف شد',
        error: 'خطا در اتصال به استریم',
        message: 'به رادیو نواک خوش آمدید • همراه لحظه‌های ناب شما',
        footer: 'طراحی و توسعه توسط <span>MiVa</span>',
        btnLabel: 'EN'
    },
    en: {
        dir: 'ltr',
        live: 'ON AIR',
        ready: 'Ready to Play',
        connecting: 'Connecting to stream...',
        playing: 'Live Streaming',
        stopped: 'Paused',
        error: 'Stream Connection Error',
        message: 'Welcome to Navak Radio • Your Pure Music Companion',
        footer: 'Crafted by <span>MiVa</span>',
        btnLabel: 'فا'
    }
};

function toggleLanguage() {
    currentLang = currentLang === 'fa' ? 'en' : 'fa';
    const t = texts[currentLang];
    document.documentElement.dir = t.dir;
    document.documentElement.lang = currentLang;
    document.getElementById('liveText').innerText = t.live;
    document.getElementById('shortMessage').innerText = t.message;
    document.getElementById('footerText').innerHTML = t.footer;
    document.getElementById('langBtn').innerText = t.btnLabel;
    statusText.innerText = isPlaying ? t.playing : t.ready;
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
            height = 6 + Math.abs(wave1 * wave2) * 38;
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
            statusText.innerText = t.playing;
            updateLockScreen();
        }).catch(() => {
            statusText.innerText = t.error;
        });
    } else {
        audio.pause();
        isPlaying = false;
        playBtn.innerText = "▶";
        coverArt.classList.remove('playing');
        statusText.innerText = t.stopped;
    }
}

function setVolume(val) {
    audio.volume = val;
}

function updateLockScreen() {
    if ('mediaSession' in navigator) {
        navigator.mediaSession.metadata = new MediaMetadata({
            title: 'Navak Radio - Live',
            artist: 'Navak Radio',
            album: 'Powered by MiVa'
        });
    }
}
