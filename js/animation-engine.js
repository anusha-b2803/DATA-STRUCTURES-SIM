/**
 * Animation Engine using D3.js for Interactive DSA Lab
 */

export class AnimationEngine {
    constructor() {
        this.svg = d3.select("#main-svg");
        this.width = 0;
        this.height = 0;
        this.speed = 5;
        this.isPaused = false;
        this.stepMode = false;
        this.stepTrigger = false;
        this.history = []; // Array of state snapshots
        this.historyIndex = -1; // Current index in history
        this.isReplaying = false;
        this.currentRunId = 0;
        this.updateDimensions();

        window.addEventListener('resize', () => this.updateDimensions());
    }

    updateDimensions() {
        const container = document.getElementById('visualization-area');
        this.width = container.clientWidth;
        // Keep initial height but allow dynamic expansion
        this.height = Math.max(container.clientHeight, this.requestedHeight || 0);
        this.svg.attr("viewBox", `0 0 ${this.width} ${this.height}`);
        this.svg.attr("height", this.height);
        this.svg.style("height", this.height + "px"); // Force CSS override
    }

    setCanvasHeight(height) {
        this.requestedHeight = height;
        this.updateDimensions();
    }

    /**
     * Deep clones relevant data properties from the visualizer.
     */
    recordState(visualizer) {
        if (!visualizer) return;

        const state = {
            data: {},
            description: document.getElementById('step-description')?.textContent || ""
        };

        for (const [key, value] of Object.entries(visualizer)) {
            // Only record data-like properties (arrays, objects, primitives, Maps, Sets)
            if (typeof value !== 'function' && key !== 'setupControls' && key !== 'svg' && key !== 'renderSpecificControls') {
                try {
                    // Try to deep clone via structuredClone (standard in modern browsers)
                    state.data[key] = structuredClone(value);
                } catch (e) {
                    // Fallback for non-clonable objects or older environments
                    if (Array.isArray(value)) {
                        state.data[key] = [...value];
                    } else if (typeof value === 'object' && value !== null) {
                        try {
                            state.data[key] = JSON.parse(JSON.stringify(value));
                        } catch (jsonErr) {
                            state.data[key] = { ...value };
                        }
                    } else {
                        state.data[key] = value;
                    }
                }
            }
        }

        // If we record redundant states (no data change AND no description change), skip
        if (this.history.length > 0) {
            const prevState = this.history[this.historyIndex];
            const prevStateStr = JSON.stringify(prevState.data);
            const currStateStr = JSON.stringify(state.data);
            if (prevStateStr === currStateStr && prevState.description === state.description) return;
        }

        // If we are recording a new state and we were in the middle of history, discard future states
        if (this.historyIndex < this.history.length - 1) {
            this.history = this.history.slice(0, this.historyIndex + 1);
        }

        this.history.push(state);
        this.historyIndex++;
    }

    /**
     * Jump to a specific state in history.
     */
    async jumpToState(index, visualizer) {
        if (index < 0 || index >= this.history.length || !visualizer) return;

        this.historyIndex = index;
        const state = this.history[index];

        // Restore properties to visualizer
        for (const [key, value] of Object.entries(state.data)) {
            try {
                visualizer[key] = structuredClone(value);
            } catch (e) {
                // Fallback for restore
                if (value && typeof value === 'object') {
                    try {
                        visualizer[key] = JSON.parse(JSON.stringify(value));
                    } catch (jsonErr) {
                        visualizer[key] = value;
                    }
                } else {
                    visualizer[key] = value;
                }
            }
        }

        // Restore description
        const descElem = document.getElementById('step-description');
        if (descElem) descElem.textContent = state.description;

        // Trigger re-render
        if (visualizer.render) {
            visualizer.render();
        }
    }

    getDelay() {
        // Map speed 1-10 to delay 2000ms - 100ms
        return 2100 - (this.speed * 200);
    }

    /**
     * Start a new execution context. Cancels any previously running context.
     * Returns the new Run ID.
     */
    startNewRun(keepHistory = true) {
        this.currentRunId++;
        this.isPaused = false;
        this.stepMode = false;
        this.stepTrigger = false;

        if (!keepHistory) {
            this.history = [];
            this.historyIndex = -1;
        }

        return this.currentRunId;
    }

    resetLayout() {
        this.requestedHeight = 0;
        this.updateDimensions();
    }

    /**
     * Check if a specific run ID is still the active context.
     */
    isValid(runId) {
        return runId === this.currentRunId;
    }

    async sleep(runId, visualizer) {
        // Record state before the sleep/pause point
        if (visualizer) {
            this.recordState(visualizer);
        }

        // If a Run ID is provided, immediately stop if it's no longer valid
        if (runId !== undefined && !this.isValid(runId)) {
            throw new Error("Animation Cancelled");
        }

        if (this.stepMode && !this.stepTrigger) {
            this.isPaused = true;
        }

        // Wait while paused, but also check for cancellation
        while (this.isPaused && !this.stepTrigger) {
            if (runId !== undefined && !this.isValid(runId)) throw new Error("Animation Cancelled");
            await new Promise(resolve => setTimeout(resolve, 100));
        }

        if (this.stepTrigger) {
            this.stepTrigger = false;
            // Stay in step mode if we were already there
            if (this.stepMode) this.isPaused = true;
            return;
        }

        // Interruptible delay loop
        const delay = this.getDelay();
        const startTime = Date.now();
        while (Date.now() - startTime < delay) {
            if (runId !== undefined && !this.isValid(runId)) throw new Error("Animation Cancelled");

            // If we suddenly pause during delay, wait in the pause loop
            if (this.isPaused && !this.stepTrigger) {
                while (this.isPaused && !this.stepTrigger) {
                    if (runId !== undefined && !this.isValid(runId)) throw new Error("Animation Cancelled");
                    await new Promise(resolve => setTimeout(resolve, 100));
                }
                return;
            }
            await new Promise(resolve => setTimeout(resolve, 50));
        }
    }

    stepNext() {
        this.stepMode = true;
        this.stepTrigger = true;
    }

    setSpeed(speed) {
        this.speed = speed;
    }

    togglePause() {
        this.isPaused = !this.isPaused;
        if (!this.isPaused) {
            this.stepMode = false; // Disable step mode when resuming
        }
        return this.isPaused;
    }

    // Helper to clear the SVG
    clear() {
        // Remove all groups (nodes), lines, paths, and text elements
        this.svg.selectAll("g, line, path, text").remove();
    }

    // Common visualization components
    drawNode(id, x, y, value, color = "var(--accent-blue)") {
        const node = this.svg.append("g")
            .attr("id", `node-${id}`)
            .attr("transform", `translate(${x}, ${y})`);

        node.append("circle")
            .attr("r", 25)
            .attr("fill", color)
            .attr("stroke", "white")
            .attr("stroke-width", 2);

        node.append("text")
            .attr("text-anchor", "middle")
            .attr("dy", ".35em")
            .attr("fill", "var(--text-main)")
            .attr("font-weight", "bold")
            .text(value);

        return node;
    }

    async highlightNode(id, color = "var(--accent-yellow)") {
        const node = this.svg.select(`#node-${id} circle`);
        const originalColor = node.attr("fill");

        await node.transition()
            .duration(300)
            .attr("fill", color)
            .end();

        return originalColor;
    }

    async swapNodes(id1, id2) {
        const node1 = this.svg.select(`#node-${id1}`);
        const node2 = this.svg.select(`#node-${id2}`);

        const pos1 = node1.attr("transform");
        const pos2 = node2.attr("transform");

        const t = d3.transition().duration(this.getDelay() * 0.8);

        await Promise.all([
            node1.transition(t).attr("transform", pos2).end(),
            node2.transition(t).attr("transform", pos1).end()
        ]);

        // Swap IDs in DOM if needed or handle via data binding
    }
}

export const engine = new AnimationEngine();
