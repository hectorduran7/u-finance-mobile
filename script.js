document.addEventListener('DOMContentLoaded', () => {

    // ==========================================
    // PERSISTENCIA Y CONTROL DE AUDIO
    // ==========================================
    const bgMusic = document.getElementById('bg-music');
    const musicToggleBtn = document.getElementById('music-toggle-btn');
    const isSorpresaPage = document.getElementById('page-sorpresa') !== null;
    
    if (bgMusic) {
        const savedTime = localStorage.getItem('audioTime');
        const isPlaying = localStorage.getItem('audioPlaying') === 'true';

        // Volume control
        const volumeSlider = document.getElementById('volume-slider');
        const volUpBtn = document.getElementById('vol-up-btn');
        const volDownBtn = document.getElementById('vol-down-btn');
        
        let savedVol = localStorage.getItem('audioVolume');
        if (savedVol !== null) {
            bgMusic.volume = parseFloat(savedVol);
        } else {
            bgMusic.volume = 0.7;
        }

        if (volumeSlider) {
            volumeSlider.value = bgMusic.volume;
            volumeSlider.addEventListener('input', (e) => {
                bgMusic.volume = e.target.value;
                localStorage.setItem('audioVolume', bgMusic.volume);
            });
            if (volUpBtn) {
                volUpBtn.addEventListener('click', () => {
                    let newVol = Math.min(1.0, parseFloat(bgMusic.volume) + 0.1);
                    bgMusic.volume = newVol;
                    volumeSlider.value = newVol;
                    localStorage.setItem('audioVolume', newVol);
                });
            }
            if (volDownBtn) {
                volDownBtn.addEventListener('click', () => {
                    let newVol = Math.max(0.0, parseFloat(bgMusic.volume) - 0.1);
                    bgMusic.volume = newVol;
                    volumeSlider.value = newVol;
                    localStorage.setItem('audioVolume', newVol);
                });
            }
        }

        if (savedTime !== null) {
            bgMusic.currentTime = parseFloat(savedTime);
        }

        if (isSorpresaPage) {
            bgMusic.pause();
            localStorage.setItem('audioPlaying', 'false');
            if(musicToggleBtn) {
                musicToggleBtn.classList.remove('hidden');
                musicToggleBtn.innerHTML = '<i class="fa-solid fa-play"></i>';
            }
        } 
        else if (isPlaying || document.getElementById('page-regalos')) {
            bgMusic.play().then(() => {
                if(musicToggleBtn) {
                    musicToggleBtn.classList.remove('hidden');
                    musicToggleBtn.innerHTML = '<i class="fa-solid fa-pause" id="play-icon"></i>';
                }
                localStorage.setItem('audioPlaying', 'true');
            }).catch((e) => {
                console.log("Autoplay requiere interacción del usuario:", e);
                if(musicToggleBtn) {
                    musicToggleBtn.classList.remove('hidden');
                    musicToggleBtn.innerHTML = '<i class="fa-solid fa-play" id="play-icon"></i>';
                }
                localStorage.setItem('audioPlaying', 'false');
            });
        }

        setInterval(() => {
            if (!bgMusic.paused) {
                localStorage.setItem('audioTime', bgMusic.currentTime);
                localStorage.setItem('audioPlaying', 'true');
            }
        }, 1000);

        // Pre-cargar voces para síntesis de voz en español
        let cachedVoices = [];
        function loadVoices() {
            if ('speechSynthesis' in window) {
                cachedVoices = window.speechSynthesis.getVoices();
            }
        }
        loadVoices();
        if ('speechSynthesis' in window && window.speechSynthesis.onvoiceschanged !== undefined) {
            window.speechSynthesis.onvoiceschanged = loadVoices;
        }

        // --- Sincronización de Voz Múltiple ---
        let playedMark1 = localStorage.getItem('playedMark1') === 'true';
        let playedMark2 = localStorage.getItem('playedMark2') === 'true';
        let playedMark3 = localStorage.getItem('playedMark3') === 'true';
        let playedMark4 = localStorage.getItem('playedMark4') === 'true';

        bgMusic.addEventListener('timeupdate', () => {
            const currentTime = bgMusic.currentTime;
            let shouldSpeak = false;

            // Reiniciar banderas si la canción vuelve a empezar (loop o recarga inicial)
            if (currentTime < 1.0) {
                playedMark1 = false; localStorage.setItem('playedMark1', 'false');
                playedMark2 = false; localStorage.setItem('playedMark2', 'false');
                playedMark3 = false; localStorage.setItem('playedMark3', 'false');
                playedMark4 = false; localStorage.setItem('playedMark4', 'false');
            }

            if (!playedMark1 && currentTime >= 7.0 && currentTime <= 8.5) {
                playedMark1 = true; localStorage.setItem('playedMark1', 'true'); shouldSpeak = true;
            } else if (!playedMark2 && currentTime >= 43.0 && currentTime <= 44.5) {
                playedMark2 = true; localStorage.setItem('playedMark2', 'true'); shouldSpeak = true;
            } else if (!playedMark3 && currentTime >= 65.0 && currentTime <= 66.5) {
                playedMark3 = true; localStorage.setItem('playedMark3', 'true'); shouldSpeak = true;
            } else if (!playedMark4 && currentTime >= 86.0 && currentTime <= 87.5) {
                playedMark4 = true; localStorage.setItem('playedMark4', 'true'); shouldSpeak = true;
            }

            if (shouldSpeak) {
                // Pausar música temporalmente para que la voz se escuche con máxima claridad
                bgMusic.pause();

                if ('speechSynthesis' in window) {
                    window.speechSynthesis.cancel(); // Limpiar colas de audio previas

                    let utter = new SpeechSynthesisUtterance("¡Joaaaaanaaaa!");
                    utter.lang = 'es-ES';
                    utter.pitch = 1.2;
                    utter.rate = 0.8;
                    utter.volume = 1.0; // Volumen al máximo de la voz

                    // Buscar explícitamente voz en español
                    let voices = window.speechSynthesis.getVoices();
                    if (!voices || voices.length === 0) voices = cachedVoices;
                    let esVoice = voices.find(v => v.lang && (v.lang.toLowerCase().includes('es') || v.lang.toLowerCase().startsWith('es')));
                    if (esVoice) utter.voice = esVoice;

                    let resumed = false;
                    const resumeMusic = () => {
                        if (resumed) return;
                        resumed = true;
                        if (bgMusic.paused) {
                            bgMusic.play().catch(e => console.log("Error al reanudar música:", e));
                        }
                        bgMusic.volume = volumeSlider ? parseFloat(volumeSlider.value) : (parseFloat(localStorage.getItem('audioVolume')) || 0.7);
                    };

                    utter.onend = resumeMusic;
                    utter.onerror = resumeMusic;

                    // Fallback de seguridad si onend no se dispara en móviles
                    setTimeout(resumeMusic, 3500);

                    window.speechSynthesis.speak(utter);
                } else {
                    setTimeout(() => {
                        if (bgMusic.paused) bgMusic.play().catch(()=>{});
                        bgMusic.volume = volumeSlider ? parseFloat(volumeSlider.value) : 0.7;
                    }, 2000);
                }
            }
        });

        window.addEventListener('beforeunload', () => {
            localStorage.setItem('audioTime', bgMusic.currentTime);
            localStorage.setItem('audioPlaying', !bgMusic.paused ? 'true' : 'false');
        });

        if (musicToggleBtn) {
            musicToggleBtn.addEventListener('click', () => {
                if (bgMusic.paused) {
                    bgMusic.play();
                    musicToggleBtn.innerHTML = '<i class="fa-solid fa-pause" id="play-icon"></i>';
                    localStorage.setItem('audioPlaying', 'true');
                } else {
                    bgMusic.pause();
                    musicToggleBtn.innerHTML = '<i class="fa-solid fa-play" id="play-icon"></i>';
                    localStorage.setItem('audioPlaying', 'false');
                }
            });
        }
    }

    // ==========================================
    // OVERLAY DE BIENVENIDA (Solo index.html)
    // ==========================================
    const enterBtn = document.getElementById('enter-btn');
    const welcomeScreen = document.getElementById('welcome-screen');
    const cssEffects = document.getElementById('css-effects');

    if (welcomeScreen && enterBtn) {
        if (localStorage.getItem('hasEntered') === 'true') {
            welcomeScreen.style.display = 'none';
        } else {
            enterBtn.addEventListener('click', () => {
                localStorage.setItem('hasEntered', 'true');

                // Ya no pronunciamos el saludo inicial aquí, 
                // se sincronizará con la pausa de la canción (timeupdate en bgMusic)

                if (bgMusic) {
                    bgMusic.volume = 0.7;
                    bgMusic.play().catch(e => console.log(e));
                    localStorage.setItem('audioPlaying', 'true');
                    if (musicToggleBtn) {
                        musicToggleBtn.classList.remove('hidden');
                        musicToggleBtn.innerHTML = '<i class="fa-solid fa-pause" id="play-icon"></i>';
                    }
                }

                initConfetti(400); 
                if(cssEffects) cssEffects.classList.remove('hidden'); 

                welcomeScreen.classList.add('fade-out');
                setTimeout(() => { welcomeScreen.style.display = 'none'; }, 1000);
            });
        }
    }

    // ==========================================
    // INICIALIZACIÓN PAGINA REGALOS (RASPA Y GANA)
    // ==========================================
    if (document.getElementById('page-regalos')) {
        setTimeout(() => {
            initScratchCards();
            initConfetti(100);
        }, 300);
    }

    // ==========================================
    // CAPÍTULO SECRETO (sorpresa.html)
    // ==========================================
    const secretLocked = document.getElementById('secret-locked');
    if (secretLocked) {
        const secretDate = new Date(2026, 7, 16, 0, 0, 0).getTime(); 
        const secretUnlocked = document.getElementById('secret-unlocked');
        let secretRevealed = false;

        function updateTimers() {
            const now = new Date().getTime();
            if (now >= secretDate) {
                if (!secretLocked.classList.contains('hidden')) {
                    secretLocked.classList.add('hidden');
                    if(secretUnlocked) secretUnlocked.classList.remove('hidden');
                }
                if (!secretRevealed) {
                    initConfetti(200); 
                    secretRevealed = true;
                }
            } else {
                secretLocked.classList.remove('hidden');
                updateCountdown('countdown-secret', secretDate - now);
            }
        }

        function updateCountdown(elementId, distance) {
            const container = document.getElementById(elementId);
            if (!container) return;
            const days = Math.floor(distance / (1000 * 60 * 60 * 24));
            const hours = Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
            const minutes = Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60));
            const seconds = Math.floor((distance % (1000 * 60)) / 1000);
            container.innerHTML = `
                <div class="time-box"><span class="number">${days}</span><span class="label">Días</span></div>
                <div class="time-box"><span class="number">${hours.toString().padStart(2, '0')}</span><span class="label">Hrs</span></div>
                <div class="time-box"><span class="number">${minutes.toString().padStart(2, '0')}</span><span class="label">Min</span></div>
                <div class="time-box"><span class="number">${seconds.toString().padStart(2, '0')}</span><span class="label">Seg</span></div>
            `;
        }
        updateTimers();
        setInterval(updateTimers, 1000);
    }
    
    // Inicializar Efectos Visuales Especiales (Polvo Estelar, Estrellas Fugaces, Chispas)
    initVFXBackground();
    initClickSparkles();
    
    // Si estamos en index y existe el carousel flork
    if (document.getElementById('flork-carousel')) {
        updateBlooperDisplay();
    }
    
    // Setup Zoom inicial
    const zoomContent = document.getElementById('zoom-content');
    if(zoomContent) {
        zoomContent.innerHTML = '<i class="fa-solid fa-location-dot" style="font-size:4rem; color:var(--ruby-accent); text-shadow:0 0 10px rgba(230,57,70,0.5);"></i><p class="mt-4" style="color:var(--text-light); font-size:1.2rem;">Acá empezó todo...</p>';
    }
});

// ==========================================
// PASTEL INTERACTIVO
// ==========================================
let candlesBlown = false;
function blowCandles() {
    if (candlesBlown) return;
    const flame1 = document.getElementById('flame1');
    const flame2 = document.getElementById('flame2');
    if(flame1) flame1.classList.add('extinguished');
    if(flame2) flame2.classList.add('extinguished');
    const smoke1 = document.getElementById('smoke1');
    const smoke2 = document.getElementById('smoke2');
    if(smoke1) smoke1.classList.remove('hidden');
    if(smoke2) smoke2.classList.remove('hidden');
    initConfetti(150);
    candlesBlown = true;
}

// ==========================================
// RASPA Y GANA (Scratch Cards)
// ==========================================
function initScratchCards() {
    const cards = document.querySelectorAll('.coupon-card');
    cards.forEach(card => {
        const canvas = card.querySelector('.scratch-canvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        const content = card.querySelector('.card-content');
        
        let isDrawing = false;
        let isRevealed = false;

        canvas.width = card.offsetWidth;
        canvas.height = card.offsetHeight;

        const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
        gradient.addColorStop(0, '#e6c27a');
        gradient.addColorStop(0.5, '#D4AF37');
        gradient.addColorStop(1, '#997a00');
        
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        ctx.fillStyle = "#fff";
        ctx.font = "bold 18px Montserrat, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
        ctx.shadowBlur = 4;
        ctx.fillText("✨ RASPA AQUÍ ✨", canvas.width/2, canvas.height/2);
        ctx.shadowBlur = 0;

        ctx.globalCompositeOperation = 'destination-out';
        ctx.lineJoin = "round";
        ctx.lineCap = "round";
        ctx.lineWidth = 35; 

        function getMousePos(e) {
            const rect = canvas.getBoundingClientRect();
            let clientX, clientY;
            if (e.touches && e.touches.length > 0) {
                clientX = e.touches[0].clientX;
                clientY = e.touches[0].clientY;
            } else {
                clientX = e.clientX;
                clientY = e.clientY;
            }
            return {
                x: clientX - rect.left,
                y: clientY - rect.top
            };
        }

        function startDrawing(e) {
            if(isRevealed) return;
            isDrawing = true;
            const pos = getMousePos(e);
            ctx.beginPath();
            ctx.moveTo(pos.x, pos.y);
            if(e.cancelable && e.type.includes('touch')) e.preventDefault();
        }

        function draw(e) {
            if (!isDrawing || isRevealed) return;
            if(e.cancelable && e.type.includes('touch')) e.preventDefault();
            const pos = getMousePos(e);
            ctx.lineTo(pos.x, pos.y);
            ctx.stroke();
            
            checkReveal();
        }

        function endDrawing() {
            isDrawing = false;
        }
        
        let checkTimeout = null;
        function checkReveal() {
            if(checkTimeout) return;
            checkTimeout = setTimeout(() => {
                const imageData = ctx.getImageData(0,0,canvas.width,canvas.height).data;
                let transparentPixels = 0;
                const step = 16;
                const totalChecks = Math.floor(imageData.length / step); 
                for(let i = 0; i < imageData.length; i += step) {
                    if(imageData[i+3] === 0) transparentPixels++;
                }
                const percent = (transparentPixels / totalChecks) * 100;
                
                if(percent > 45) {
                    reveal();
                }
                checkTimeout = null;
            }, 100); 
        }

        function reveal() {
            isRevealed = true;
            card.dataset.scratched = "true";
            canvas.style.transition = 'opacity 0.8s ease';
            canvas.style.opacity = '0';
            content.style.opacity = '1';
            
            setTimeout(() => {
                canvas.style.display = 'none';
                initConfetti(30); 
            }, 800);
        }

        canvas.addEventListener('mousedown', startDrawing);
        canvas.addEventListener('mousemove', draw);
        window.addEventListener('mouseup', endDrawing);

        canvas.addEventListener('touchstart', startDrawing, {passive: false});
        canvas.addEventListener('touchmove', draw, {passive: false});
        window.addEventListener('touchend', endDrawing);
    });
}

// ==========================================
// MODALES & CLIC EN TARJETA (Página Regalos)
// ==========================================
function handleCardClick(cardElement, title, desc, icon) {
    if (cardElement.dataset.scratched !== "true") {
        return;
    }
    openGiftModal(title, desc, icon);
}

function openGiftModal(title, description, iconClass) {
    const modal = document.getElementById('coupon-modal');
    if(!modal) return;
    document.getElementById('modal-title').innerText = title;
    document.getElementById('modal-desc').innerText = description;
    const iconElem = document.getElementById('modal-icon');
    if(iconElem && iconClass) iconElem.className = `fa-solid ${iconClass} gold-text icon-large mb-4`;
    modal.classList.remove('hidden');
    initConfetti(50); 
}
function closeModal() {
    const modal = document.getElementById('coupon-modal');
    if(modal) modal.classList.add('hidden');
}
function openMpModal() {
    const modal = document.getElementById('mp-modal');
    const prankView = document.getElementById('mp-prank-view');
    const revealView = document.getElementById('mp-reveal-view');
    const bromaAudio = document.getElementById('broma-audio');
    const bgMusic = document.getElementById('bg-music');

    if (!modal) return;

    if (!prankPlayed) {
        // --- PASO 1: LA BROMA ---
        if (bgMusic) {
            savedBgVolume = bgMusic.volume;
            bgMusic.pause(); // Pausar fccancion.mp3 para que se escuche la risa
        }

        // Reproducir risa de broma inmediatamente
        if (bromaAudio) {
            bromaAudio.currentTime = 0;
            bromaAudio.play().catch(err => console.log("Audio broma error:", err));
        }

        // Mostrar Vista 1 (Error 404 de broma)
        if (prankView) prankView.classList.remove('hidden');
        if (revealView) revealView.classList.add('hidden');
        modal.classList.remove('hidden');
    } else {
        // Si ya pasó la broma, mostrar directamente la revelación real
        revealRealGift();
    }
}

let prankPlayed = false;
let savedBgVolume = null;

function revealRealGift() {
    const modal = document.getElementById('mp-modal');
    const prankView = document.getElementById('mp-prank-view');
    const revealView = document.getElementById('mp-reveal-view');
    const bromaAudio = document.getElementById('broma-audio');
    const bgMusic = document.getElementById('bg-music');

    prankPlayed = true;

    // Detener la risa
    if (bromaAudio) {
        bromaAudio.pause();
        bromaAudio.currentTime = 0;
    }

    // Reanudar música de fondo
    if (bgMusic) {
        const storedVol = parseFloat(localStorage.getItem('audioVolume')) || 0.7;
        bgMusic.volume = savedBgVolume !== null ? savedBgVolume : storedVol;
        if (bgMusic.paused) {
            bgMusic.play().catch(e => console.log("Reanudar música error:", e));
        }
    }

    // Cambiar de vista a la revelación real
    if (prankView) prankView.classList.add('hidden');
    if (revealView) revealView.classList.remove('hidden');
    if (modal) modal.classList.remove('hidden');

    // Ráfaga masiva de confeti
    initConfetti(600);
}

function closeMpModal() {
    const modal = document.getElementById('mp-modal');
    const bromaAudio = document.getElementById('broma-audio');
    const bgMusic = document.getElementById('bg-music');

    if (modal) modal.classList.add('hidden');

    // Detener risa si estaba activa
    if (bromaAudio) {
        bromaAudio.pause();
        bromaAudio.currentTime = 0;
    }

    // Reanudar música de fondo si estaba pausada por la broma
    if (bgMusic) {
        const storedVol = parseFloat(localStorage.getItem('audioVolume')) || 0.7;
        bgMusic.volume = storedVol;
        if (bgMusic.paused && localStorage.getItem('audioPlaying') === 'true') {
            bgMusic.play().catch(() => {});
        }
    }
}
window.onclick = function(event) {
    const couponModal = document.getElementById('coupon-modal');
    const mpModal = document.getElementById('mp-modal');
    if (event.target === couponModal) closeModal();
    if (event.target === mpModal) {
        if (!prankPlayed) {
            revealRealGift();
        } else {
            closeMpModal();
        }
    }
}

// ==========================================
// DETRÁS DE ESCENAS (FLORK BLOOPERS)
// ==========================================
const bloopersData = [
    { text: "Yo peleando con Chrome a las 3 AM para que la canción sonara sola al entrar a la página.", img: "images/flork1.svg" },
    { text: "Cuando las velas de la torta se negaban a apagarse en el código por más que hiciera clic.", img: "images/flork2.svg" },
    { text: "Creando 80 subcarpetas por error hasta entender cómo funcionaba la carpeta RegaloJoana.", img: "images/flork3.svg" },
    { text: "Revisando el código 100 veces para asegurarme de que quedara perfecto para tu cumple #22.", img: "images/flork4.svg" }
];
let currentBlooper = 0;

function updateBlooperDisplay() {
    const p = document.getElementById('blooper-text');
    const img = document.getElementById('blooper-img');
    if(!p || !img) return;
    
    p.style.opacity = 0;
    img.style.opacity = 0;
    
    setTimeout(() => {
        p.innerText = '"' + bloopersData[currentBlooper].text + '"';
        img.src = bloopersData[currentBlooper].img;
        p.style.opacity = 1;
        img.style.opacity = 1;
    }, 300);
}

function nextBlooper() {
    currentBlooper = (currentBlooper + 1) % bloopersData.length;
    updateBlooperDisplay();
}

function prevBlooper() {
    currentBlooper = (currentBlooper - 1 + bloopersData.length) % bloopersData.length;
    updateBlooperDisplay();
}

// ==========================================
// CONFETI CANVAS
// ==========================================
function initConfetti(particleCount = 100) {
    const canvas = document.getElementById('confetti-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const particles = [];
    const colors = ['#D4AF37', '#E63946', '#ffffff', '#f4a261'];
    for (let i = 0; i < particleCount; i++) {
        particles.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height - canvas.height,
            r: Math.random() * 6 + 3,
            dx: Math.random() * 5 - 2.5,
            dy: Math.random() * 4 + 3,
            color: colors[Math.floor(Math.random() * colors.length)],
            tilt: Math.floor(Math.random() * 10) - 10,
            tiltAngleIncrement: (Math.random() * 0.07) + 0.05,
            tiltAngle: 0
        });
    }
    let animationFrameId;
    function animate() {
        animationFrameId = requestAnimationFrame(animate);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        let allDead = true;
        particles.forEach(p => {
            p.tiltAngle += p.tiltAngleIncrement;
            p.y += p.dy;
            p.x += Math.sin(p.tiltAngle) * 2;
            if (p.y < canvas.height) allDead = false;
            ctx.beginPath();
            ctx.lineWidth = p.r;
            ctx.strokeStyle = p.color;
            ctx.moveTo(p.x + p.tilt + p.r, p.y);
            ctx.lineTo(p.x + p.tilt, p.y + p.tilt + p.r);
            ctx.stroke();
        });
        if (allDead) {
            cancelAnimationFrame(animationFrameId);
            ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
    }
    animate();
}
window.addEventListener('resize', () => {
    const canvas = document.getElementById('confetti-canvas');
    if(canvas) {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
});

// ==========================================
// MINIJUEGO ARCADE
// ==========================================
let arcadeInterval = null;
let arcadeScore = 0;
let isArcadeRunning = false;

function startArcadeGame() {
    if(isArcadeRunning) return;
    const gameArea = document.getElementById('arcade-area');
    const basket = document.getElementById('arcade-basket');
    const scoreDisplay = document.getElementById('arcade-score');
    if(!gameArea || !basket || !scoreDisplay) return;

    isArcadeRunning = true;
    arcadeScore = 0;
    scoreDisplay.innerText = `Puntos: ${arcadeScore}/220`;
    gameArea.style.display = 'block'; 

    document.querySelectorAll('.arcade-item').forEach(el => el.remove());

    const goodItems = ['🍔', '🥩', '🐈‍⬛', '🐕‍🦺', '❤️', '📱', '🎮'];
    const badItems = ['🍣', '🌧️', '💧', '⏰', '🪳'];

    function moveBasket(clientX) {
        const rect = gameArea.getBoundingClientRect();
        let x = clientX - rect.left;
        if (x < 30) x = 30;
        if (x > rect.width - 30) x = rect.width - 30;
        let basketX = (x / rect.width) * 100;
        basket.style.left = `${basketX}%`;
    }

    gameArea.addEventListener('mousemove', (e) => moveBasket(e.clientX));
    gameArea.addEventListener('touchmove', (e) => {
        e.preventDefault(); 
        moveBasket(e.touches[0].clientX);
    }, {passive: false});

    let spawnSpeed = 1000;
    let fallSpeed = 3;
    let spawnerTimeout;

    function spawnItem() {
        if(!isArcadeRunning) return;
        
        const isGood = Math.random() > 0.3; 
        const itemArray = isGood ? goodItems : badItems;
        const emoji = itemArray[Math.floor(Math.random() * itemArray.length)];

        const item = document.createElement('div');
        item.className = 'arcade-item';
        item.innerText = emoji;
        item.dataset.isGood = isGood;
        item.style.left = `${Math.random() * 80 + 10}%`;
        item.style.top = '-40px';
        gameArea.appendChild(item);
        
        if(spawnSpeed > 400) spawnSpeed -= 15;
        if(fallSpeed < 8) fallSpeed += 0.05;

        spawnerTimeout = setTimeout(spawnItem, spawnSpeed);
    }

    spawnItem();

    function gameLoop() {
        if(!isArcadeRunning) return;

        const items = document.querySelectorAll('.arcade-item');
        const basketRect = basket.getBoundingClientRect();

        items.forEach(item => {
            let top = parseFloat(item.style.top);
            top += fallSpeed;
            item.style.top = `${top}px`;

            const itemRect = item.getBoundingClientRect();

            if (itemRect.bottom >= basketRect.top + 10 && 
                itemRect.top <= basketRect.bottom &&
                itemRect.right >= basketRect.left && 
                itemRect.left <= basketRect.right) {
                
                if(item.dataset.isGood === "true") {
                    arcadeScore += 10;
                    createScorePopup("+10", itemRect.left, itemRect.top, true);
                } else {
                    arcadeScore -= 15;
                    createScorePopup("-15", itemRect.left, itemRect.top, false);
                }
                item.remove();
                
                if (arcadeScore < 0) arcadeScore = 0;
                scoreDisplay.innerText = `Puntos: ${arcadeScore}/220`;

                if (arcadeScore >= 220) {
                    endArcadeGame(true);
                }
            } else if (top > gameArea.clientHeight) {
                item.remove();
            }
        });

        arcadeInterval = requestAnimationFrame(gameLoop);
    }
    
    gameLoop();
    
    function createScorePopup(text, x, y, isPositive) {
        const popup = document.createElement('div');
        popup.innerText = text;
        popup.style.position = 'fixed';
        popup.style.left = `${x}px`;
        popup.style.top = `${y}px`;
        popup.style.color = isPositive ? '#D4AF37' : '#E63946';
        popup.style.fontWeight = 'bold';
        popup.style.fontSize = '1.5rem';
        popup.style.pointerEvents = 'none';
        popup.style.zIndex = '1000';
        popup.style.transition = 'all 0.5s ease-out';
        document.body.appendChild(popup);
        
        requestAnimationFrame(() => {
            popup.style.transform = 'translateY(-30px)';
            popup.style.opacity = '0';
        });
        
        setTimeout(() => popup.remove(), 500);
    }
}

function endArcadeGame(won) {
    isArcadeRunning = false;
    cancelAnimationFrame(arcadeInterval);
    const scoreDisplay = document.getElementById('arcade-score');
    if (won) {
        scoreDisplay.innerText = `¡LO LOGRASTE! 🎉`;
        initConfetti(500); 
    }
    document.querySelectorAll('.arcade-item').forEach(el => el.remove());
}

// ==========================================
// RULETA 6 SECCIONES (1% chance jackpot)
// ==========================================
let isSpinning = false;
function spinRoulette() {
    if(isSpinning) return;
    const wheel = document.getElementById('roulette-wheel');
    const resultDisplay = document.getElementById('roulette-result');
    if(!wheel || !resultDisplay) return;

    isSpinning = true;
    resultDisplay.innerText = "Girando...";
    
    let isJackpot = Math.random() < 0.01; 
    let targetSlice;

    if (isJackpot) {
        targetSlice = 2; // Slice de $100.000
    } else {
        const commons = [0, 1, 3, 4, 5];
        targetSlice = commons[Math.floor(Math.random() * commons.length)];
    }

    const sliceAngle = 60; // 360 / 6
    const extraSpins = 5; 
    const randomOffset = Math.floor(Math.random() * 30) - 15; 

    const centerOfSlice = sliceAngle / 2; 
    const finalAngle = (360 - centerOfSlice - (targetSlice * sliceAngle)) + randomOffset + (360 * extraSpins);

    wheel.style.transition = 'transform 4s cubic-bezier(0.33, 1, 0.68, 1)';
    wheel.style.transform = `rotate(${finalAngle}deg)`;

    setTimeout(() => {
        const prizes = ["Cupón de Masaje", "Vale de Helado", "¡$100.000! 😱", "Vale de Comida", "Vale de Película", "Vale de Ropa"];
        resultDisplay.innerText = `¡Ganaste: ${prizes[targetSlice]}!`;
        if(isJackpot) initConfetti(800);
        else initConfetti(50);
        isSpinning = false;
        
        const currentRotation = finalAngle % 360;
        wheel.style.transition = 'none';
        wheel.style.transform = `rotate(${currentRotation}deg)`;
        wheel.offsetHeight; 
    }, 4000);
}

// ==========================================
// EFECTOS ESPECIALES VISUALES (VFX)
// 1. POLVO ESTELAR & ESTRELLAS FUGACES (CANVAS)
// 2. EXPLOSIÓN DE CHISPAS AL TOCAR/CLIC
// ==========================================
let vfxMousePos = { x: -1000, y: -1000 };

function initVFXBackground() {
    const canvas = document.getElementById('vfx-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    
    function resizeCanvas() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Seguimiento del cursor / toque táctil para reacción interactiva
    window.addEventListener('mousemove', (e) => {
        vfxMousePos.x = e.clientX;
        vfxMousePos.y = e.clientY;
    });
    window.addEventListener('touchmove', (e) => {
        if (e.touches && e.touches[0]) {
            vfxMousePos.x = e.touches[0].clientX;
            vfxMousePos.y = e.touches[0].clientY;
        }
    }, { passive: true });

    // --- POLVO ESTELAR (STARDUST PARTICLES) ---
    const stardustCount = Math.min(80, Math.floor((window.innerWidth * window.innerHeight) / 12000));
    const stardustParticles = [];
    const colors = [
        'rgba(212, 175, 55, ',   // Oro brillante
        'rgba(230, 57, 70, ',    // Rubí
        'rgba(255, 215, 0, ',    // Amarillo dorado
        'rgba(255, 182, 193, ',  // Rosa suave
        'rgba(255, 255, 255, '   // Blanco diamante
    ];

    for (let i = 0; i < stardustCount; i++) {
        stardustParticles.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            baseRadius: Math.random() * 2 + 0.8,
            vx: (Math.random() - 0.5) * 0.4,
            vy: (Math.random() - 0.5) * 0.4,
            colorPrefix: colors[Math.floor(Math.random() * colors.length)],
            alpha: Math.random() * 0.7 + 0.2,
            alphaSpeed: (Math.random() * 0.02 + 0.005) * (Math.random() < 0.5 ? 1 : -1),
            glow: Math.random() * 8 + 4
        });
    }

    // --- ESTRELLAS FUGACES (SHOOTING STARS) ---
    const shootingStars = [];
    let lastSpawnTime = Date.now();
    let nextSpawnDelay = 2000 + Math.random() * 3000;

    function spawnShootingStar() {
        const startX = Math.random() * canvas.width * 0.8 + canvas.width * 0.2;
        const startY = Math.random() * (canvas.height * 0.4);
        const speed = Math.random() * 8 + 10;
        const angle = (Math.PI / 4) + (Math.random() * 0.2 - 0.1); // ~45 grados
        const length = Math.random() * 120 + 80;
        
        shootingStars.push({
            x: startX,
            y: startY,
            vx: -Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            length: length,
            thickness: Math.random() * 1.5 + 1.2,
            opacity: 1.0,
            fadeSpeed: 0.015 + Math.random() * 0.01,
            isGold: Math.random() < 0.6
        });
    }

    function animateVFX() {
        requestAnimationFrame(animateVFX);
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // 1. Dibujar Partículas de Polvo Estelar
        stardustParticles.forEach(p => {
            // Reacción interactiva táctil / ratón
            const dx = vfxMousePos.x - p.x;
            const dy = vfxMousePos.y - p.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < 130 && dist > 0) {
                const force = (130 - dist) / 130;
                p.x -= (dx / dist) * force * 1.5;
                p.y -= (dy / dist) * force * 1.5;
            }

            // Movimiento suave normal
            p.x += p.vx;
            p.y += p.vy;

            // Envoltura de pantalla
            if (p.x < 0) p.x = canvas.width;
            if (p.x > canvas.width) p.x = 0;
            if (p.y < 0) p.y = canvas.height;
            if (p.y > canvas.height) p.y = 0;

            // Parpadeo / Twinkle
            p.alpha += p.alphaSpeed;
            if (p.alpha > 0.9) { p.alpha = 0.9; p.alphaSpeed = -p.alphaSpeed; }
            if (p.alpha < 0.15) { p.alpha = 0.15; p.alphaSpeed = -p.alphaSpeed; }

            // Trazar partícula brillante
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.baseRadius, 0, Math.PI * 2);
            ctx.fillStyle = p.colorPrefix + p.alpha + ')';
            ctx.shadowColor = p.colorPrefix + '0.8)';
            ctx.shadowBlur = p.glow;
            ctx.fill();
            ctx.shadowBlur = 0;
        });

        // 2. Generar y Dibujar Estrellas Fugaces
        const now = Date.now();
        if (now - lastSpawnTime > nextSpawnDelay) {
            spawnShootingStar();
            lastSpawnTime = now;
            nextSpawnDelay = 2500 + Math.random() * 3500;
        }

        for (let i = shootingStars.length - 1; i >= 0; i--) {
            const s = shootingStars[i];
            s.x += s.vx;
            s.y += s.vy;
            s.opacity -= s.fadeSpeed;

            if (s.opacity <= 0 || s.x < -200 || s.y > canvas.height + 200) {
                shootingStars.splice(i, 1);
                continue;
            }

            const speedMagnitude = Math.sqrt(s.vx * s.vx + s.vy * s.vy);
            const tailX = s.x - (s.vx / speedMagnitude) * s.length;
            const tailY = s.y - (s.vy / speedMagnitude) * s.length;

            const grad = ctx.createLinearGradient(s.x, s.y, tailX, tailY);
            if (s.isGold) {
                grad.addColorStop(0, `rgba(255, 255, 255, ${s.opacity})`);
                grad.addColorStop(0.3, `rgba(212, 175, 55, ${s.opacity * 0.8})`);
                grad.addColorStop(1, `rgba(230, 57, 70, 0)`);
            } else {
                grad.addColorStop(0, `rgba(255, 255, 255, ${s.opacity})`);
                grad.addColorStop(0.3, `rgba(230, 57, 70, ${s.opacity * 0.8})`);
                grad.addColorStop(1, `rgba(212, 175, 55, 0)`);
            }

            ctx.beginPath();
            ctx.moveTo(s.x, s.y);
            ctx.lineTo(tailX, tailY);
            ctx.strokeStyle = grad;
            ctx.lineWidth = s.thickness;
            ctx.lineCap = 'round';
            ctx.shadowColor = s.isGold ? 'rgba(212, 175, 55, 0.9)' : 'rgba(230, 57, 70, 0.9)';
            ctx.shadowBlur = 10;
            ctx.stroke();
            ctx.shadowBlur = 0;
        }
    }

    animateVFX();
}

// 2. EXPLOSIÓN DE CHISPAS AL TOCAR/CLIC (CLICK SPARKLES)
function initClickSparkles() {
    function createSparkleBurst(x, y) {
        const particleCount = 15;
        const colors = ['#D4AF37', '#E63946', '#FFFFFF', '#FFD700', '#FFAAA6'];
        
        for (let i = 0; i < particleCount; i++) {
            const sparkle = document.createElement('div');
            sparkle.className = 'click-sparkle';
            
            const color = colors[Math.floor(Math.random() * colors.length)];
            const size = Math.random() * 6 + 4; // 4px a 10px
            const angle = Math.random() * Math.PI * 2;
            const distance = Math.random() * 65 + 20; // 20px a 85px
            const dx = Math.cos(angle) * distance;
            const dy = Math.sin(angle) * distance;
            
            sparkle.style.left = `${x}px`;
            sparkle.style.top = `${y}px`;
            sparkle.style.width = `${size}px`;
            sparkle.style.height = `${size}px`;
            sparkle.style.backgroundColor = color;
            sparkle.style.boxShadow = `0 0 10px ${color}, 0 0 20px ${color}`;
            sparkle.style.setProperty('--dx', `${dx}px`);
            sparkle.style.setProperty('--dy', `${dy}px`);
            
            document.body.appendChild(sparkle);
            setTimeout(() => sparkle.remove(), 750);
        }
    }

    window.addEventListener('click', (e) => {
        createSparkleBurst(e.clientX, e.clientY);
    });

    window.addEventListener('touchstart', (e) => {
        if (e.touches && e.touches[0]) {
            createSparkleBurst(e.touches[0].clientX, e.touches[0].clientY);
        }
    }, { passive: true });
}

// ==========================================
// DE ARGENTINA AL UNIVERSO (ZOOM OUT)
// ==========================================
let zoomStep = 0;
let particleInterval = null;

function nextZoomStep() {
    const zoomContent = document.getElementById('zoom-content');
    const zoomStars = document.getElementById('zoom-stars');
    const zoomFlash = document.getElementById('zoom-flash');
    const btn = document.getElementById('zoom-btn');
    if(!zoomContent || !btn) return;

    zoomStep++;
    
    // Activar destello de luz cinemático (Lens Flare Flash)
    if (zoomFlash) {
        zoomFlash.classList.add('active');
        setTimeout(() => zoomFlash.classList.remove('active'), 350);
    }

    // Alejar primero
    zoomContent.style.transform = 'scale(0.1)';
    zoomContent.style.opacity = '0';

    setTimeout(() => {
        zoomContent.style.transition = 'none';
        
        if (zoomStep === 1) {
            // Nivel 2: Tierra
            zoomContent.innerHTML = '<img src="images/tierra.svg" alt="Tierra" style="width:250px; height:250px; filter: drop-shadow(0 0 20px #4ea8de);"><p class="mt-4 text-light" style="font-size:1.3rem;">Planeta Tierra...</p>';
            zoomStars.style.opacity = '0.3';
        } else if (zoomStep === 2) {
            // Nivel 3: Sistema Solar
            zoomContent.innerHTML = '<img src="images/sistemasolar.svg" alt="Sistema Solar" style="width:300px; height:300px;"><p class="mt-4 text-light" style="font-size:1.3rem;">Sistema Solar...</p>';
            zoomStars.style.opacity = '0.6';
        } else if (zoomStep === 3) {
            // Nivel 4: Vía Láctea & Red Cósmica con Canvas
            zoomContent.innerHTML = `
                <div style="position:relative; width:100%; height:100%;">
                    <canvas id="cosmic-canvas" style="position:absolute; top:0; left:0; width:100%; height:100%; opacity:0.8;"></canvas>
                    <div style="position:absolute; top:50%; left:50%; transform:translate(-50%, -50%); display:flex; flex-direction:column; align-items:center;">
                        <i class="fa-solid fa-hurricane" style="font-size:8rem; color:#e0aaff; text-shadow:0 0 50px #e0aaff;"></i>
                        <p class="mt-4 text-light" style="font-size:1.4rem;">Vía Láctea y Más Allá...</p>
                    </div>
                </div>
            `;
            zoomStars.style.opacity = '0.9';
            
            // Iniciar partículas de lienzo
            setTimeout(() => {
                const canvas = document.getElementById('cosmic-canvas');
                if(canvas) {
                    const ctx = canvas.getContext('2d');
                    canvas.width = canvas.offsetWidth;
                    canvas.height = canvas.offsetHeight;
                    const parts = [];
                    for(let i=0; i<150; i++){
                        parts.push({
                            x: Math.random() * canvas.width,
                            y: Math.random() * canvas.height,
                            r: Math.random() * 2,
                            dy: (Math.random() * 1) + 0.5
                        });
                    }
                    function drawCosmic() {
                        ctx.clearRect(0,0,canvas.width,canvas.height);
                        ctx.fillStyle = "#fff";
                        parts.forEach(p => {
                            ctx.beginPath();
                            ctx.arc(p.x, p.y, p.r, 0, Math.PI*2);
                            ctx.fill();
                            p.y += p.dy;
                            if(p.y > canvas.height) p.y = 0;
                        });
                        particleInterval = requestAnimationFrame(drawCosmic);
                    }
                    drawCosmic();
                }
            }, 100);
        } else if (zoomStep === 4) {
            // Final
            if(particleInterval) cancelAnimationFrame(particleInterval);
            zoomContent.innerHTML = '<p class="glow-text-ruby" style="font-size:1.8rem; padding:1.5rem; font-family:var(--font-heading); max-width:800px; margin:0 auto; line-height:1.4;">"En medio de un universo infinitamente grande e inmenso... mi lugar favorito siempre sos vos. Te amo infinitamente. ❤️✨"</p>';
            zoomStars.style.background = 'radial-gradient(ellipse at center, rgba(230, 57, 70, 0.2) 0%, #090A0F 100%)';
            btn.style.display = 'none';
            initConfetti(200);
        }

        // Efecto visual inmersivo
        zoomContent.style.transform = 'scale(4)';
        
        setTimeout(() => {
            zoomContent.style.transition = 'transform 2.5s cubic-bezier(0.25, 1, 0.5, 1), opacity 1.5s ease';
            zoomContent.style.transform = 'scale(1)';
            zoomContent.style.opacity = '1';
        }, 50);

    }, 1200);
}

// ==========================================
// DEMOSTRACIÓN MATEMÁTICA (HEART CANVAS)
// ==========================================
let heartAnimId = null;
function drawHeartMath() {
    const canvas = document.getElementById('math-heart-canvas');
    if(!canvas) return;
    const ctx = canvas.getContext('2d');
    
    // Clear
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const centerX = canvas.width / 2;
    const centerY = canvas.height / 2 + 10;
    const scale = 8;
    
    // Draw Axes
    ctx.beginPath();
    ctx.strokeStyle = "rgba(255,255,255,0.15)";
    ctx.lineWidth = 1;
    ctx.moveTo(0, centerY); ctx.lineTo(canvas.width, centerY);
    ctx.moveTo(centerX, 0); ctx.lineTo(centerX, canvas.height);
    ctx.stroke();

    let t = 0;
    ctx.beginPath();
    ctx.strokeStyle = "#E63946";
    ctx.lineWidth = 3;
    ctx.shadowColor = "rgba(230, 57, 70, 0.8)";
    ctx.shadowBlur = 10;
    
    if(heartAnimId) cancelAnimationFrame(heartAnimId);

    // Parametric Heart Equation
    // x = 16 sin^3(t)
    // y = 13 cos(t) - 5 cos(2t) - 2 cos(3t) - cos(4t)
    function getHeartX(t) { return 16 * Math.pow(Math.sin(t), 3); }
    function getHeartY(t) { return 13 * Math.cos(t) - 5 * Math.cos(2*t) - 2 * Math.cos(3*t) - Math.cos(4*t); }

    let startX = centerX + getHeartX(t) * scale;
    let startY = centerY - getHeartY(t) * scale; 
    ctx.moveTo(startX, startY);

    function trace() {
        t += 0.05;
        if(t > Math.PI * 2) {
            ctx.closePath();
            ctx.fillStyle = "rgba(230, 57, 70, 0.4)";
            ctx.fill();
            initConfetti(50);
            return;
        }
        
        let x = centerX + getHeartX(t) * scale;
        let y = centerY - getHeartY(t) * scale;
        
        ctx.lineTo(x, y);
        ctx.stroke();
        
        heartAnimId = requestAnimationFrame(trace);
    }
    trace();
}
