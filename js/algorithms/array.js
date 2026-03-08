import { engine } from '../animation-engine.js';

export default class ArrayVisualizer {
    constructor() {
        this.array = [];
        this.setupControls();
    }

    setupControls() {
        const controls = document.getElementById('algo-controls');
        controls.innerHTML = `
            <div class="control-row">
                <div class="input-group">
                    <label>Value</label>
                    <input type="number" id="arr-val" placeholder="e.g. 42">
                </div>
                <div class="input-group">
                    <label>Index</label>
                    <input type="number" id="arr-idx" placeholder="e.g. 2">
                </div>
            </div>
            <div class="btn-group">
                <button id="arr-insert-end" class="btn-primary">Insert End</button>
                <button id="arr-insert-idx" class="btn-info">Insert at Index</button>
                <button id="arr-delete-idx" class="btn-danger">Delete at Index</button>
                <button id="arr-search" class="btn-outline">Search</button>
            </div>
        `;

        document.getElementById('arr-insert-end').onclick = () => this.insertEnd();
        document.getElementById('arr-insert-idx').onclick = () => this.insertIndex();
        document.getElementById('arr-delete-idx').onclick = () => this.deleteIndex();
        document.getElementById('arr-search').onclick = () => this.search();
    }

    async init() {
        this.array = [];
        this.render(); engine.recordState(this);
        this.updateInfo();
    }

    reset() {
        this.render(); engine.recordState(this);
        document.getElementById('step-description').textContent = "Array reset. Ready.";
    }

    updateInfo() {
        const expl = document.getElementById('algo-explanation');
        if (expl) expl.textContent = "An Array is a linear data structure that collects elements of the same data type and stores them in contiguous memory locations.";

        const pseudo = document.getElementById('algo-pseudocode');
        if (pseudo) pseudo.innerHTML = `<code>
Insert (end): arr[length] = value; length++
Insert (index i): 
  Shift elements right from i
  arr[i] = value
Delete (index i):
  Shift elements left from i+1
Search:
  linear scan through elements
        </code>`;

        const tc = document.getElementById('time-complexity');
        if (tc) tc.textContent = "O(n) search/modify";

        const sc = document.getElementById('space-complexity');
        if (sc) sc.textContent = "O(n)";
    }

    render() {
        engine.clear();
        const startX = engine.width / 2 - (this.array.length * 60) / 2;
        const startY = engine.height / 2;

        this.array.forEach((val, i) => {
            const g = engine.svg.append("g")
                .attr("id", `elem-${i}`)
                .attr("class", "graph-node") // Using graph-node for dropshadow
                .attr("transform", `translate(${startX + i * 60}, ${startY})`);

            g.append("rect")
                .attr("width", 50)
                .attr("height", 50)
                .attr("fill", "var(--bg-card)")
                .attr("stroke", "var(--accent-blue)")
                .attr("stroke-width", 2)
                .attr("rx", 5);

            g.append("text")
                .attr("x", 25)
                .attr("y", 25)
                .attr("dy", ".35em")
                .attr("text-anchor", "middle")
                .attr("fill", "var(--text-main)")
                .text(val);

            g.append("text")
                .attr("x", 25)
                .attr("y", -10)
                .attr("text-anchor", "middle")
                .attr("fill", "var(--text-dim)")
                .attr("font-size", "12px")
                .text(i);
        });
    }

    getVal() {
        const v = parseInt(document.getElementById('arr-val').value);
        if (isNaN(v)) { window.showToast("Please enter a valid value", "error"); return null; }
        return v;
    }

    getIdx() {
        const i = parseInt(document.getElementById('arr-idx').value);
        if (isNaN(i)) { window.showToast("Please enter a valid index", "error"); return null; }
        return i;
    }

    clearInputs() {
        document.getElementById('arr-val').value = '';
        document.getElementById('arr-idx').value = '';
    }

    async insertEnd() {
        const val = this.getVal();
        if (val === null) return;
        if (this.array.length >= 10) { window.showToast("Array overflow (max 10)", "error"); return; }

        const runId = engine.startNewRun();
        try {
            document.getElementById('step-description').textContent = `Inserting ${val} at the end.`;

            this.array.push(val);
            this.render(); engine.recordState(this);
            const newElem = d3.select(`#elem-${this.array.length - 1} rect`);
            newElem.attr("fill", "var(--accent-green)");
            await engine.sleep(runId, this);
            newElem.transition().duration(500).attr("fill", "var(--bg-card)");
            this.clearInputs();

            // Pause after completion
            engine.isPaused = true;
            const playIcon = document.querySelector('#play-pause i');
            if (playIcon) playIcon.className = 'fas fa-play';

        } catch (e) {
            if (e.message === "Animation Cancelled") return;
            throw e;
        }
    }

    async insertIndex() {
        const val = this.getVal();
        const idx = this.getIdx();
        if (val === null || idx === null) return;
        if (idx < 0 || idx > this.array.length) { window.showToast("Index out of bounds", "error"); return; }
        if (this.array.length >= 10) { window.showToast("Array overflow (max 10)", "error"); return; }

        const runId = engine.startNewRun();
        try {
            document.getElementById('step-description').textContent = `Inserting ${val} at index ${idx}. Prepared for shifting...`;

            // 1. Shift existing elements right visually
            const transitions = [];
            for (let i = this.array.length - 1; i >= idx; i--) {
                const elem = d3.select(`#elem-${i}`);
                if (!elem.empty()) {
                    const currentTransform = elem.attr("transform");
                    const [x, y] = currentTransform.match(/-?\d+\.?\d*/g).map(Number);
                    transitions.push(
                        elem.transition()
                            .duration(500)
                            .attr("transform", `translate(${x + 60}, ${y})`)
                            .end()
                    );
                }
            }

            if (transitions.length > 0) {
                document.getElementById('step-description').textContent = `Shifting elements right to create space at index ${idx}...`;
                await Promise.all(transitions);
            }

            // 2. Update logic and render at the new position
            this.array.splice(idx, 0, val);
            this.render();
            engine.recordState(this);

            // 3. Highlight the new element
            const newElem = d3.select(`#elem-${idx} rect`);
            newElem.attr("fill", "var(--accent-green)");
            await engine.sleep(runId, this);
            newElem.transition().duration(500).attr("fill", "var(--bg-card)");

            this.clearInputs();
            document.getElementById('step-description').textContent = `Inserted ${val} at index ${idx}.`;

            // Pause after completion
            engine.isPaused = true;
            const playIcon = document.querySelector('#play-pause i');
            if (playIcon) playIcon.className = 'fas fa-play';

        } catch (e) {
            if (e.message === "Animation Cancelled") {
                this.render();
                return;
            }
            throw e;
        }
    }

    async deleteIndex() {
        const idx = this.getIdx();
        if (idx === null) return;
        if (idx < 0 || idx >= this.array.length) { window.showToast("Index out of bounds", "error"); return; }

        const runId = engine.startNewRun();
        try {
            document.getElementById('step-description').textContent = `Deleting element at index ${idx}.`;

            // 1. Highlight the target
            const targetGroup = d3.select(`#elem-${idx}`);
            targetGroup.select("rect").transition().duration(300).attr("fill", "var(--accent-red)");
            await engine.sleep(runId, this);

            // 2. Animate target moving up and fading out
            await targetGroup.transition()
                .duration(500)
                .attr("transform", `translate(${targetGroup.attr("transform").split(',')[0].split('(')[1]}, ${engine.height / 2 - 100})`)
                .style("opacity", 0)
                .end();

            // 3. Update logical array
            this.array.splice(idx, 1);

            // 4. Animate other elements shifting left
            const transitions = [];
            for (let i = idx; i < this.array.length; i++) {
                // The element that was at i+1 is now at i
                // But in the DOM it still has id `#elem-${i+1}` (until render)
                const nextElem = d3.select(`#elem-${i + 1}`);
                if (!nextElem.empty()) {
                    const currentTransform = nextElem.attr("transform");
                    const [x, y] = currentTransform.match(/-?\d+\.?\d*/g).map(Number);
                    transitions.push(
                        nextElem.transition()
                            .duration(500)
                            .attr("transform", `translate(${x - 60}, ${y})`)
                            .end()
                    );
                }
            }

            if (transitions.length > 0) {
                document.getElementById('step-description').textContent = `Elements shifting left to fill the gap...`;
                await Promise.all(transitions);
            }

            // 5. Final render and record state
            this.render();
            engine.recordState(this);

            document.getElementById('step-description').textContent = `Deleted element at index ${idx}. Animation complete.`;
            this.clearInputs();

            // Pause after completion
            engine.isPaused = true;
            const playIcon = document.querySelector('#play-pause i');
            if (playIcon) playIcon.className = 'fas fa-play';

        } catch (e) {
            if (e.message === "Animation Cancelled") {
                this.render(); // Redraw to ensure consistency if cancelled
                return;
            }
            throw e;
        }
    }

    async search() {
        const val = this.getVal();
        if (val === null) return;

        const runId = engine.startNewRun();
        try {
            document.getElementById('step-description').textContent = `Searching for ${val} linearly...`;
            let found = -1;
            for (let i = 0; i < this.array.length; i++) {
                const rect = d3.select(`#elem-${i} rect`);
                rect.transition().duration(300).attr("fill", "var(--accent-yellow)");
                await engine.sleep(runId, this);

                if (this.array[i] === val) {
                    rect.transition().duration(300).attr("fill", "var(--accent-green)");
                    document.getElementById('step-description').textContent = `Found ${val} at index ${i}`;
                    found = i;
                    await engine.sleep(runId, this);
                    rect.transition().duration(500).attr("fill", "var(--bg-card)");
                    break;
                } else {
                    rect.transition().duration(300).attr("fill", "var(--bg-card)");
                }
            }
            if (found === -1) {
                document.getElementById('step-description').textContent = `${val} not found in array.`;
                window.showToast("Value not found", "warning");
            }
            this.clearInputs();

            // Pause after completion
            engine.isPaused = true;
            const playIcon = document.querySelector('#play-pause i');
            if (playIcon) playIcon.className = 'fas fa-play';

        } catch (e) {
            if (e.message === "Animation Cancelled") return;
            throw e;
        }
    }
}

