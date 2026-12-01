// Единственный внешний скрипт сайта (docs/stages/2-features.md#скрипт). Без него всё работает, только проще:
// ролики — по кнопке, «было и стало» — переключателями, пункты раскрываются без анимации там, где её не умеет CSS. Тема и вход на сайт — во встроенном скрипте app.html
(() => {
	// Ролики играют, только пока видны: скрытый вариант другой темы не пересекает экран и стоит
	if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
		const io = new IntersectionObserver(
			(entries) => entries.forEach((e) => (e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause())),
			{ threshold: 0.4 }
		);
		for (const video of document.querySelectorAll('video[data-loop]')) {
			video.controls = false;
			io.observe(video);
		}
	}

	// Раскрытие пунктов плавное само по CSS (::details-content и interpolate-size). Где браузер не умеет анимировать
	// высоту до auto (Firefox), высоту ведёт скрипт: от текущей до новой, закрытие — с паузой до конца анимации
	if (!CSS.supports('interpolate-size', 'allow-keywords') && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
		for (const details of document.querySelectorAll('details[data-expander]')) {
			const summary = details.querySelector(':scope > summary');
			let anim;
			summary.addEventListener('click', (e) => {
				// Ссылка в заголовке («Подробнее») ведёт на свою страницу, пункт не раскрывает
				if (e.target.closest('a')) return;
				e.preventDefault();
				const from = details.offsetHeight;
				const closing = details.open && details.dataset.closing === undefined;
				anim?.cancel();
				if (closing) details.dataset.closing = '';
				else {
					delete details.dataset.closing;
					details.open = true;
				}
				// Полная высота — по детям: обёртка содержимого (::details-content) сама может ещё расти
				const to = closing ? summary.offsetHeight : [...details.children].reduce((h, el) => h + el.offsetHeight, 0);
				details.style.overflow = 'clip';
				anim = details.animate({ height: [`${from}px`, `${to}px`] }, { duration: 350, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
				anim.onfinish = () => {
					if (closing) details.open = false;
					delete details.dataset.closing;
					details.style.overflow = '';
					anim = undefined;
				};
			});
		}
	}

	// Граница «было и стало» тянется мышью и пальцем, с клавиатуры — стрелками, Home и End
	for (const box of document.querySelectorAll('[data-compare]')) {
		const area = box.querySelector('[data-compare-area]');
		const handle = box.querySelector('[data-compare-handle]');
		const radios = box.querySelectorAll('input[type=radio]');
		// Значение держим здесь: CSS-переменная посреди плавного перехода отдала бы промежуточное
		let pos = 50;
		const set = (value) => {
			pos = Math.min(100, Math.max(0, value));
			box.style.setProperty('--pos', `${pos}%`);
			handle.setAttribute('aria-valuenow', Math.round(pos));
			radios.forEach((r) => (r.checked = false));
		};
		const follow = (e) => {
			const rect = area.getBoundingClientRect();
			set(((e.clientX - rect.left) / rect.width) * 100);
		};
		handle.setAttribute('role', 'slider');
		handle.tabIndex = 0;
		area.addEventListener('pointerdown', (e) => {
			area.setPointerCapture(e.pointerId);
			box.dataset.dragging = '';
			follow(e);
		});
		area.addEventListener('pointermove', (e) => area.hasPointerCapture(e.pointerId) && follow(e));
		area.addEventListener('lostpointercapture', () => delete box.dataset.dragging);
		handle.addEventListener('keydown', (e) => {
			const step = { ArrowLeft: -5, ArrowRight: 5, Home: -100, End: 100 }[e.key];
			if (step === undefined) return;
			e.preventDefault();
			set(pos + step);
		});
		// Переключатель снова решает сам: снимаем значение, которое поставило перетаскивание
		radios.forEach((r) =>
			r.addEventListener('change', () => {
				pos = r.value === 'before' ? 100 : 0;
				box.style.removeProperty('--pos');
				handle.setAttribute('aria-valuenow', pos);
			})
		);
	}
})();
