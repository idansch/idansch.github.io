const player = document.querySelector('.turntable');
const audio = player.querySelector('audio');
const preview = player.querySelector('.preview');
const wave = preview.querySelector('.wave');
const time = preview.querySelector('.time');

for (let i = 0; i < 40; i++) {
    const bar = document.createElement('i');
    bar.style.height = (18 + 80 * Math.abs(Math.sin(i * 1.8) * Math.cos(i * .29))) + '%';
    wave.append(bar);
}

function updatePlayback() {
    const playing = !audio.paused;
    player.classList.toggle('playing', playing);
    preview.setAttribute('aria-label', (playing ? 'Pause' : 'Play') + ' Echo music preview');
    const elapsed = audio.ended ? 0 : audio.currentTime;
    const duration = audio.duration || 16;
    const progress = elapsed / duration * wave.childElementCount;
    Array.from(wave.children).forEach((bar, index) => {
        bar.classList.toggle('elapsed', index < progress);
    });
    time.textContent = '0:' + String(Math.round(duration - elapsed)).padStart(2, '0');
}

for (const event of ['play', 'pause', 'ended', 'timeupdate']) {
    audio.addEventListener(event, updatePlayback);
}
preview.addEventListener('click', async () => {
    if (!audio.paused) return audio.pause();
    try {
        await audio.play();
    } catch (error) {
        if (error.name !== 'AbortError') {
            preview.hidden = true;
            audio.controls = true;
        }
    }
});
document.addEventListener('visibilitychange', () => {
    if (document.hidden) audio.pause();
});
preview.hidden = false;

const lineups = document.querySelectorAll('.band-lineups figure');
const controls = document.querySelector('.band-controls');
if (controls && lineups.length > 1) {
    let current = 0;
    function changeTrio(step) {
        lineups[current].hidden = true;
        current = (current + step + lineups.length) % lineups.length;
        lineups[current].hidden = false;
        controls.querySelector('span').textContent = (current + 1) + ' / ' + lineups.length;
    }
    const [previous, next] = controls.querySelectorAll('button');
    previous.addEventListener('click', () => changeTrio(-1));
    next.addEventListener('click', () => changeTrio(1));
    controls.hidden = false;
}
