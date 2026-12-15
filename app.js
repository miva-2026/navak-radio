const audio = document.getElementById('radioStream');
const playBtn = document.getElementById('playBtn');
const coverArt = document.getElementById('coverArt');
const statusText = document.getElementById('statusText');
const canvas = document.getElementById('eqCanvas');
const ctx = canvas.getContext('2d');

// ثبت سرویس ورکر برای نصب اپلیکیشن روی گوشی
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
}

// لینک استریم کانال‌ها
const streams = {
    fa: 'https://navakmusic.ir',
    en: 'https://navakmusic.ir'
};

let isPlaying = false;
let currentLang = 'fa';
let currentChannel = 'fa';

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
        msgFa: 'پخش زنده موسیقی ایرانی • همراه لحظه‌های ناب شما',
        msgEn: 'پخش زنده برترین موزیک‌های روز دنیا • Navak International',
        footer: 'طراحی و توسعه توسط <span>MiVa</span> • تمامی حقوق محفوظ است © 2026',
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
        chFa: 'Persian Music',
        chEn: 'International',
        msgFa: 'Live Persian Hits • Your Pure Music Companion',
        msgEn: 'Live Global Hits • Navak International Channel',
        footer: 'Crafted by <span>MiVa</span> • All Rights Reserved © 2026',
        btnLabel: 'فا'
    }
};

function updateTexts() {
    const t = texts[currentLang];
    document.documentElement.dir = t.dir;
    document.documentElement.lang = currentLang;
    document.getElementById('liveText').innerText = t.live;
    document.getElementById('btnFa').innerText = t.chFa;
    document.getElementById('btnEn').innerText = t.chEn;
    document.getElementById('shortMessage').innerText = currentChannel === 'fa' ? t.msgFa : t.msgEn;
    document.getElementById('footerText').innerHTML = t.footer;
    document.getElementById('langBtn').innerText = t.btnLabel;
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
    audio.src = streams[channel];
    
    if (isPlaying) {
        statusText.innerText = texts[currentLang].connecting;
        audio.play().then(() => {
            statusText.innerText = texts[currentLang].playing;
            updateLockScreen();
        }).catch(() => {
            statusText.innerText = texts[currentLang].error;
        });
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
            height = 6 + Math.abs(wave1 * wave2) * 34;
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
            title: currentChannel === 'fa' ? 'Navak Radio - Persian' : 'Navak Radio - International',
            artist: 'Navak Radio',
            album: 'Powered by MiVa'
        });
    }
}
