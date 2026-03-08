import { engine } from './js/animation-engine.js';

document.addEventListener('DOMContentLoaded', () => {
    initApp();
});

async function initApp() {
    initTheme();
    setupEventListeners();

    const urlParams = new URLSearchParams(window.location.search);
    const algoId = urlParams.get('algo');

    if (algoId) {
        await loadVisualizer(algoId);
    } else {
        const visualizationArea = document.getElementById('visualization-area');
        if (visualizationArea) {
            visualizationArea.innerHTML += `
                <div class="no-algo-overlay" style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); text-align: center; z-index: 50;">
                    <div style="font-size: 4rem; margin-bottom: 1rem; opacity: 0.5;">🔍</div>
                    <h2 style="color: var(--text-main); margin-bottom: 0.5rem;">Ready to Explore?</h2>
                    <p style="color: var(--text-dim); margin-bottom: 1.5rem;">Select an algorithm from the home page to start visualizing.</p>
                    <a href="index.html" class="btn-primary" style="text-decoration: none; padding: 0.8rem 2rem;">Go to Home</a>
                </div>
            `;
        }
        document.getElementById('algo-explanation').textContent = "Pick an algorithm to see its details here.";
        document.getElementById('algo-pseudocode').innerHTML = "<code>// Selected algorithm's code will appear here</code>";
    }
}

function initTheme() {
    const savedTheme = localStorage.getItem('dsa-theme') || 'dark';
    setTheme(savedTheme);

    const toggle = document.getElementById('theme-toggle');
    if (toggle) {
        toggle.onclick = () => {
            const currentTheme = document.documentElement.getAttribute('data-theme');
            const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
            setTheme(newTheme);
            if (window.currentVisualizer && window.currentVisualizer.render) {
                window.currentVisualizer.render();
            }
        };
    }
}

function setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('dsa-theme', theme);
    const icon = document.querySelector('#theme-toggle i');
    if (icon) {
        icon.className = theme === 'dark' ? 'fas fa-moon' : 'fas fa-sun';
    }
}

function setupEventListeners() {
    const speedSlider = document.getElementById('speed-slider');
    if (speedSlider) {
        speedSlider.addEventListener('input', (e) => {
            engine.setSpeed(parseInt(e.target.value));
        });
    }

    const prevBtn = document.getElementById('prev-step');
    const playBtn = document.getElementById('play-pause');
    const nextBtn = document.getElementById('next-step');
    const clearBtn = document.getElementById('clear-btn');
    const resetBtn = document.getElementById('reset-btn');

    // Attach engine globally so it can be accessed
    window.animationEngine = engine;

    if (prevBtn) {
        prevBtn.addEventListener('click', () => {
            // Cancel current run
            engine.startNewRun(true);

            if (engine.historyIndex > 0) {
                engine.jumpToState(engine.historyIndex - 1, window.currentVisualizer);
                if (window.showToast) window.showToast("Undo Step", "info");
            } else {
                if (window.currentVisualizer && window.currentVisualizer.reset) {
                    window.currentVisualizer.reset();
                }
                if (window.showToast) window.showToast("At beginning", "warning");
            }

            const playIcon = document.querySelector('#play-pause i');
            if (playIcon) playIcon.className = 'fas fa-play';
        });
    }

    if (playBtn) {
        playBtn.addEventListener('click', async () => {
            // If animation is finished and we have history, perform Replay
            if (engine.isPaused && (engine.historyIndex === engine.history.length - 1) && engine.history.length > 1) {
                if (window.showToast) window.showToast("Replaying animation...", "success");

                engine.startNewRun(true);
                const runId = engine.currentRunId;

                // Jump to start
                await engine.jumpToState(0, window.currentVisualizer);

                // Play through history
                for (let i = 1; i < engine.history.length; i++) {
                    if (!engine.isValid(runId)) break;
                    await engine.jumpToState(i, window.currentVisualizer);
                    await engine.sleep(runId); // Standard delay
                }

                if (engine.isValid(runId)) {
                    if (window.showToast) window.showToast("Replay complete", "success");
                    const playIcon = document.querySelector('#play-pause i');
                    if (playIcon) playIcon.className = 'fas fa-play';
                }
                return;
            }

            const isNowPaused = engine.togglePause();
            playBtn.innerHTML = isNowPaused ? '<i class="fas fa-play"></i>' : '<i class="fas fa-pause"></i>';
            if (window.showToast) window.showToast(isNowPaused ? "Paused" : "Resumed", "info");
        });
    }

    if (nextBtn) {
        nextBtn.addEventListener('click', () => {
            // If we have future history (after an undo), jump to it
            if (engine.historyIndex < engine.history.length - 1) {
                engine.jumpToState(engine.historyIndex + 1, window.currentVisualizer);
                if (window.showToast) window.showToast("Redo Step", "info");
            } else {
                engine.stepNext();
                if (window.showToast) window.showToast("Next Step", "info");
            }

            const playIcon = document.querySelector('#play-pause i');
            if (playIcon) playIcon.className = 'fas fa-play';
        });
    }

    if (clearBtn) {
        clearBtn.addEventListener('click', () => {
            engine.startNewRun(false); // Clear history
            if (window.currentVisualizer && window.currentVisualizer.init) {
                window.currentVisualizer.init(); // init() clears everything
                if (window.showToast) window.showToast("Data Cleared", "info");
            }
        });
    }

    if (resetBtn) {
        resetBtn.addEventListener('click', () => {
            engine.startNewRun(true); // Preserve history
            if (window.currentVisualizer && window.currentVisualizer.reset) {
                window.currentVisualizer.reset(); // reset() keeps data but resets animation
                if (window.showToast) window.showToast("Animation Reset", "info");
            } else if (window.currentVisualizer && window.currentVisualizer.init) {
                window.currentVisualizer.init();
            }
        });
    }
}

async function loadVisualizer(algoId) {
    engine.clear();
    engine.resetLayout(); // Clear scroll height for new algorithm
    engine.startNewRun(false); // Clear history for new algorithm

    // Set Title
    const titleHeader = document.getElementById('algo-title-header');
    if (titleHeader) {
        titleHeader.textContent = algoId.split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
    }

    try {
        const module = await import(`./js/algorithms/${algoId}.js`);

        let VisualizerClass = module.default;
        if (!VisualizerClass) {
            VisualizerClass = Object.values(module).find(val => typeof val === 'function' && val.name.endsWith('Visualizer'));
        }

        if (VisualizerClass) {
            window.currentVisualizer = new VisualizerClass();
            if (window.currentVisualizer.init) {
                await window.currentVisualizer.init();
            }
        } else {
            const expl = document.getElementById('algo-explanation');
            if (expl) expl.textContent = `Failed to find visualizer class in ${algoId}.js`;
        }
    } catch (error) {
        console.error("Failed to load visualizer:", error);
        const expl = document.getElementById('algo-explanation');
        if (expl) expl.textContent = `Error loading algorithm: ${algoId}. It might not be implemented yet.`;
    }
}

window.showToast = function (message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    // Clear existing toasts to prevent spam (Singleton pattern)
    container.innerHTML = '';

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;

    let icon = 'info-circle';
    if (type === 'success') icon = 'check-circle';
    if (type === 'error') icon = 'exclamation-circle';
    if (type === 'warning') icon = 'exclamation-triangle';

    toast.innerHTML = `<i class="fas ${icon}"></i> <span>${message}</span>`;

    container.appendChild(toast);

    setTimeout(() => {
        toast.style.animation = 'slideOut 0.3s forwards';
        setTimeout(() => toast.remove(), 300);
    }, 2500); // Slightly shorter duration
};
