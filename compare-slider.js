// A comparison slider for a video: <video class="compare" data-name="videos/x" aria-label="what it shows">. It shows x.webp and loads x.mp4 when somebody presses play. Both have "before" in the left half and
// "after" in the right half, so the two are always the same picture. The halves are drawn into the same slider that the images use. A page can have hundreds: a picture is only loaded when it comes near the screen.
const label = (path, text) => `<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="${path}" fill="currentColor"/></svg>${text}`;
const PLAY = label('M2 0l10 6-10 6z', 'Play'), PAUSE = label('M1 0h4v12H1zM7 0h4v12H7z', 'Pause');
const speaker = path => `<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M2 7h3l5-4v14l-5-4H2z" fill="currentColor"/><path d="${path}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;
const MUTED = speaker('M13 7.5l5 5M18 7.5l-5 5'), SOUND = speaker('M13 7a4 4 0 0 1 0 6M15.5 4.5a7.5 7.5 0 0 1 0 11');
document.querySelectorAll('video.compare').forEach(video => {
	const slider = document.createElement('img-comparison-slider'), bar = document.createElement('div');
	bar.className = 'compare-controls';
	slider.innerHTML = '<canvas slot="first" width="1" height="1"></canvas><canvas slot="second" width="1" height="1"></canvas><svg slot="handle" width="48" height="48" viewBox="0 0 48 48"><circle cx="24" cy="24" r="20" fill="#fff"/><path d="M19 17l-7 7 7 7M29 17l7 7-7 7" fill="none" stroke="#1b1b1b" stroke-width="3"/></svg>';
	bar.innerHTML = '<button type="button">' + PLAY + '</button><input type="range" min="0" max="1" step="any" value="0" aria-label="Position"><button type="button" class="sound"></button>';
	const [play, position, sound] = bar.children, canvases = slider.querySelectorAll('canvas');
	const paint = (source, w, h) => canvases.forEach((c, i) => { if (c.width !== w) { c.width = w; c.height = h; } c.getContext('2d').drawImage(source, i * w, 0, w, h, 0, 0, w, h); });
	const draw = () => {
		if (!video.videoWidth || video.readyState < 2) return;
		paint(video, video.videoWidth / 2, video.videoHeight);
		position.value = video.currentTime / video.duration || 0;
	};
	const run = () => { draw(); if (!video.paused) requestAnimationFrame(run); };
	const name = video.dataset.name;
	const load = () => { if (video.src) return; video.src = name + '.mp4'; };
	const image = new Image(), still = () => { if (!video.src && image.naturalWidth) paint(image, image.naturalWidth / 2, image.naturalHeight); };
	image.onload = still;
	new IntersectionObserver(entries => {
		if (entries.at(-1).isIntersecting) { image.src ? still() : image.src = name + '.webp'; return; }
		if (video.src) { video.pause(); video.removeAttribute('src'); video.load(); position.value = 0; }      // far away again: hundreds of open videos and drawn pictures would fill the memory
		canvases.forEach(c => { c.width = c.height = 1; });
	}, { rootMargin: '1000px' }).observe(slider);
	video.addEventListener('error', () => { if (video.src) position.replaceWith(Object.assign(document.createElement('p'), { textContent: 'This video could not be loaded.' })); });
	video.muted = video.loop = video.playsInline = true; video.hidden = true;
	video.addEventListener('seeked', draw);
	video.addEventListener('play', () => {
		document.querySelectorAll('video.compare').forEach(other => { if (other !== video) other.pause(); });      // one at a time
		video.currentTime = video.currentTime;      // a jump to where it is: without it Firefox can stand still for seconds here and before the first loop (tools/reports/_tools/clipplayer.js)
		play.innerHTML = PAUSE; run();
	});
	video.addEventListener('pause', () => { play.innerHTML = PLAY; });
	play.onclick = () => { load(); video.paused ? video.play().catch(() => {}) : video.pause(); };
	position.oninput = () => {
		load();
		const move = () => { video.currentTime = position.value * video.duration; };
		video.duration ? move() : video.addEventListener('loadedmetadata', move, { once: true });
	};
	const showSound = () => { sound.innerHTML = video.muted ? MUTED : SOUND; sound.title = video.muted ? 'Turn sound on' : 'Mute'; sound.setAttribute('aria-label', sound.title); };
	sound.onclick = () => { const muted = !video.muted; document.querySelectorAll('video.compare').forEach(v => { v.muted = muted; }); };      // for all videos of the page
	video.addEventListener('volumechange', showSound);
	showSound();
	canvases.forEach((c, i) => { c.setAttribute('role', 'img'); c.setAttribute('aria-label', (video.getAttribute('aria-label') || name) + (i ? ', after' : ', before')); });
	video.after(slider, bar);
});
