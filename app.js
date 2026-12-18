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
        high: 'https://' + baseHost + '/listen/radiomusic/radio.mp3',
        low: 'https://' + baseHost + '/listen/radiomusic/low.mp3',
        api: 'https://' + baseHost + '/api/nowplaying/radiomusic'
    },
    en: {
        high: 'https://' + baseHost + '/listen/' + stationEn + '/radio.mp3',
        low: 'https://' + baseHost + '/listen/' + stationEn + '/low.mp3',
        api: 'https://' + baseHost + '/api/nowplaying/' + stationEn
    }
};

let isPlaying = false;
let currentLang = 'fa';
let currentChannel = 'fa';
let currentQuality = 'high';
let metadataTimer = null;
let sleepTimeout = null;
let sleepActive = false;
let sleepMinutes = 0;

audio.src = channelsConfig.fa.high;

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
        qLabel: 'کیفیت پخش:',
        qHigh: 'بالا',
        qLow: 'پایین',
        nextLabel: 'بعدی:',
        message: 'رادیو نواک ، همراه لحظه‌های ناب شما',
        footer: 'طراحی و توسعه توسط <span>MiVa</span> • تمامی حقوق محفوظ است © 2026',
        btnLabel: 'EN',
        installBtn: '📲 دریافت اپ',
        sleepBtn: '🌙 تایمر خواب',
        shareBtn: '📤 اشتراک‌گذاری'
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
        qLabel: 'Quality:',
        qHigh: 'High',
        qLow: 'Low',
        nextLabel: 'Next:',
        message: 'Navak Radio, Your Pure Music Companion',
        footer: 'Crafted by <span>MiVa</span> • All Rights Reserved © 2026',
        btnLabel: 'فا',
        installBtn: '📲 Get App',
        sleepBtn: '🌙 Sleep Timer',
        shareBtn: '📤 Share'
    }
};

function updateTexts() {
    const t = texts[currentLang];
    document.documentElement.dir = t.dir;
    document.documentElement.lang = currentLang;

    document.getElementById('liveText').innerText = t.live;
    document.getElementById('btnFa').innerText = (currentChannel === 'fa' ? '✓ ' : '') + t.chFa;
    document.getElementById('btnEn').innerText = (currentChannel === 'en' ? '✓ ' : '') + t.chEn;
    document.getElementById('qualityLabel').innerText = t.qLabel;
    document.getElementById('qHigh').innerText = t.qHigh;
    document.getElementById('qLow').innerText = t.qLow;
    document.getElementById('nextSongLabel').innerText = t.nextLabel;
    document.getElementById('shortMessage').innerText = t.message;
    document.getElementById('footerText').innerHTML = t.footer;
    document.getElementById('langBtn').innerText = t.btnLabel;
    document.getElementById('installBtn').innerText = t.installBtn;
    document.getElementById('shareBtn').innerText = t.shareBtn;

    const sleepEl = document.getElementById('sleepBtn');
    if (sleepActive) {
        sleepEl.innerText = currentLang === 'en' ? `✓ Sleep (${sleepMinutes}m)` : `✓ خواب (${sleepMinutes} دقیقه)`;
    } else {
        sleepEl.innerText = t.sleepBtn;
    }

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
    reloadStream();
}

function switchQuality(quality) {
    if (currentQuality === quality) return;
    currentQuality = quality;
    document.getElementById('qHigh').classList.toggle('active', quality === 'high');
    document.getElementById('qLow').classList.toggle('active', quality === 'low');
    reloadStream();
}

function reloadStream() {
    audio.src = channelsConfig[currentChannel][currentQuality];
    if (isPlaying) {
        statusText.innerText = texts[currentLang].connecting;
        audio.load();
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
            document.getElementById('trackName1').innerText = titleStr;
            document.getElementById('trackName2').innerText = titleStr;
            updateLockScreen(song.title || song.text, song.artist || 'Navak Radio');
        }
        const nextSong = data?.playing_next?.song;
        const nextBox = document.getElementById('nextSongBox');
        if (nextSong && nextSong.text && nextBox) {
            document.getElementById('nextSongLabel').innerText = texts[currentLang].nextLabel;
            document.getElementById('nextSongName').innerText = nextSong.text;
            nextBox.classList.add('visible');
        }
    } catch (e) {
        document.getElementById('trackName1').innerText = '🎵 Navak Radio - Live Broadcast';
        document.getElementById('trackName2').innerText = '🎵 Navak Radio - Live Broadcast';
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
            height = 6 + Math.abs(wave1 * wave2) * 30;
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
        audio.src = channelsConfig[currentChannel][currentQuality];
        audio.load();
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
        document.getElementById('nextSongBox').classList.remove('visible');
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

audio.addEventListener('stalled', () => {
    if (isPlaying) {
        audio.load();
        audio.play().catch(() => {});
    }
});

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

function handleSleepClick() {
    if (sleepActive) {
        clearTimeout(sleepTimeout);
        sleepActive = false;
        sleepMinutes = 0;
        const btn = document.getElementById('sleepBtn');
        btn.classList.remove('active-timer');
        btn.innerText = texts[currentLang].sleepBtn;
        return;
    }
    const isEn = currentLang === 'en';
    document.getElementById('sleepModalTitle').innerText = isEn ? 'Smart Sleep Timer' : 'تایمر خواب هوشمند';
    document.getElementById('sleepModalSub').innerText = isEn ? 'Radio will stop automatically after:' : 'پخش رادیو پس از زمان انتخابی متوقف می‌شود:';
    document.getElementById('sleep15').innerText = isEn ? '15 Minutes' : '۱۵ دقیقه';
    document.getElementById('sleep30').innerText = isEn ? '30 Minutes' : '۳۰ دقیقه';
    document.getElementById('sleep60').innerText = isEn ? '60 Minutes' : '۶۰ دقیقه';
    document.getElementById('closeSleepBtn').innerText = isEn ? 'Close' : 'بستن';
    document.getElementById('sleepModal').classList.add('open');
}

function setSleepTimer(mins) {
    clearTimeout(sleepTimeout);
    sleepActive = true;
    sleepMinutes = mins;
    const btn = document.getElementById('sleepBtn');
    btn.classList.add('active-timer');
    btn.innerText = currentLang === 'en' ? `✓ Sleep (${mins}m)` : `✓ خواب (${mins} دقیقه)`;
    document.getElementById('sleepModal').classList.remove('open');

    sleepTimeout = setTimeout(() => {
        if (isPlaying) togglePlay();
        sleepActive = false;
        sleepMinutes = 0;
        btn.classList.remove('active-timer');
        btn.innerText = texts[currentLang].sleepBtn;
    }, mins * 60 * 1000);
}

function openShareModal() {
    const isEn = currentLang === 'en';
    document.getElementById('shareModalTitle').innerText = isEn ? 'Share Navak Radio' : 'اشتراک‌گذاری رادیو نواک';
    document.getElementById('shareModalSub').innerText = isEn ? 'Invite friends to listen live:' : 'رادیو نواک را به دوستان خود معرفی کنید:';
    document.getElementById('shTelegram').innerText = isEn ? '✈️ Share on Telegram' : '✈️ ارسال در تلگرام';
    document.getElementById('shWhatsapp').innerText = isEn ? '💬 Share on WhatsApp' : '💬 ارسال در واتساپ';
    document.getElementById('shInstagram').innerText = isEn ? '📸 Share on Instagram (Copy Link)' : '📸 اشتراک در اینستاگرام (کپی لینک)';
    document.getElementById('shSms').innerText = isEn ? '📩 Send via SMS' : '📩 ارسال با پیامک (SMS)';
    document.getElementById('closeShareBtn').innerText = isEn ? 'Close' : 'بستن';
    document.getElementById('shareModal').classList.add('open');
}

function closeModal(id, e, force) {
    if (force || e.target.id === id) {
        document.getElementById(id).classList.remove('open');
    }
}

function shareTo(platform) {
    const siteUrl = 'https://' + 'navakmusic' + '.' + 'ir';
    const msg = currentLang === 'en'
        ? `Listen to Navak Radio live 24/7: ${siteUrl}`
        : `پخش زنده ۲۴ ساعته رادیو نواک (موزیک فارسی و خارجی): ${siteUrl}`;
    const encMsg = encodeURIComponent(msg);
    const encUrl = encodeURIComponent(siteUrl);

    if (platform === 'telegram') {
        window.open('https://' + 't.me/share/url?url=' + encUrl + '&text=' + encMsg, '_blank');
    } else if (platform === 'whatsapp') {
        window.open('https://' + 'api.whatsapp' + '.com/send?text=' + encMsg, '_blank');
    } else if (platform === 'sms') {
        window.location.href = 'sms:?body=' + encMsg;
    } else if (platform === 'instagram') {
        navigator.clipboard.writeText(msg).then(() => {
            alert(currentLang === 'en' ? 'Link copied! Opening Instagram...' : 'لینک و متن دعوت کپی شد! در حال باز کردن اینستاگرام...');
            window.open('https://' + 'www.instagram' + '.com/', '_blank');
        });
    }
}
