import { engine } from '../animation-engine.js';

export default class HeapVisualizer {
    constructor() {
        this.heap = [];
        this.isMinHeap = true;
        this.setupControls();
    }

    setupControls() {
        const controls = document.getElementById('algo-controls');
        controls.innerHTML = `
            <div class="control-row">
                <div class="input-group">
                    <label>Value</label>
                    <input type="number" id="heap-val" placeholder="e.g. 42">
                </div>
            </div>
            <div class="btn-group">
                <button id="heap-insert" class="btn-primary">Insert</button>
                <button id="heap-extract" class="btn-danger">Extract Root</button>
            </div>
            <div class="btn-group" style="margin-top:10px;">
                <button id="heap-toggle" class="btn-outline">Switch to MAX Heap</button>
            </div>
        `;

        document.getElementById('heap-insert').onclick = () => this.insert();
        document.getElementById('heap-extract').onclick = () => this.extract();
        document.getElementById('heap-toggle').onclick = () => this.toggleType();
    }

    async init() {
        this.heap = []; // start empty
        this.render(); engine.recordState(this);
        this.updateInfo();
    }

    updateInfo() {
        const type = this.isMinHeap ? "Min" : "Max";
        document.getElementById('algo-title-header').textContent = `${type} Heap Visualization`;

        const expl = document.getElementById('algo-explanation');
        if (expl) expl.textContent = `A ${type} Heap is a complete binary tree where the parent node is strictly ${this.isMinHeap ? 'less' : 'greater'} than or equal to its child nodes.`;

        const pseudo = document.getElementById('algo-pseudocode');
        if (pseudo) pseudo.innerHTML = `<code>
Insert(val):
  arr.push(val)
  HeapifyUp(${type})
Extract Root:
  arr[0] = arr.pop()
  HeapifyDown(${type})
        </code>`;

        const tc = document.getElementById('time-complexity');
        if (tc) tc.textContent = "Time: O(log n)";

        const sc = document.getElementById('space-complexity');
        if (sc) sc.textContent = "Space: O(n)";
    }

    render() {
        engine.clear();
        if (this.heap.length === 0) return;

        // Draw flat array
        const sqStart = engine.width / 2 - (this.heap.length * 40) / 2;
        this.heap.forEach((val, i) => {
            const g = engine.svg.append("g").attr("class", "arr-node").attr("transform", `translate(${sqStart + i * 40}, 30)`);
            g.append("rect").attr("width", 35).attr("height", 35).attr("fill", "var(--bg-card)").attr("stroke", "var(--border-color)");
            g.append("text").attr("x", 17.5).attr("y", 17.5).attr("dy", ".35em").attr("text-anchor", "middle").attr("fill", "var(--text-main)").text(val);
            g.append("text").attr("x", 17.5).attr("y", -5).attr("font-size", "10px").attr("text-anchor", "middle").attr("fill", "var(--text-dim)").text(i);
        });

        // Calculate Tree Positions
        let positions = [];
        const levels = Math.ceil(Math.log2(this.heap.length + 1));
        const rootY = 100;

        for (let i = 0; i < this.heap.length; i++) {
            let level = Math.floor(Math.log2(i + 1));
            let offset = i - (Math.pow(2, level) - 1);
            let totalNodesOnLevel = Math.pow(2, level);
            let spacingX = engine.width / (totalNodesOnLevel + 1);
            let posX = spacingX * (offset + 1);
            let posY = rootY + level * 70;
            positions[i] = { x: posX, y: posY };
        }

        // Draw Tree Edges
        for (let i = 0; i < this.heap.length; i++) {
            let left = 2 * i + 1;
            let right = 2 * i + 2;
            if (left < this.heap.length) {
                engine.svg.append("line").attr("class", "graph-edge")
                    .attr("x1", positions[i].x).attr("y1", positions[i].y)
                    .attr("x2", positions[left].x).attr("y2", positions[left].y)
                    .attr("stroke", "var(--border-color)").attr("stroke-width", 2);
            }
            if (right < this.heap.length) {
                engine.svg.append("line").attr("class", "graph-edge")
                    .attr("x1", positions[i].x).attr("y1", positions[i].y)
                    .attr("x2", positions[right].x).attr("y2", positions[right].y)
                    .attr("stroke", "var(--border-color)").attr("stroke-width", 2);
            }
        }

        // Draw Tree Nodes
        for (let i = 0; i < this.heap.length; i++) {
            const g = engine.svg.append("g")
                .attr("id", `node-${i}`)
                .attr("class", "graph-node")
                .attr("transform", `translate(${positions[i].x}, ${positions[i].y})`);

            g.append("circle")
                .attr("r", 20)
                .attr("fill", "var(--bg-card)")
                .attr("stroke", "var(--accent-blue)")
                .attr("stroke-width", 2);

            g.append("text")
                .attr("dy", ".35em")
                .attr("text-anchor", "middle")
                .attr("fill", "var(--text-main)")
                .text(this.heap[i]);
        }
    }

    getVal() {
        const v = parseInt(document.getElementById('heap-val').value);
        if (isNaN(v)) { window.showToast("Please enter a valid value", "error"); return null; }
        return v;
    }

    compare(a, b) {
        return this.isMinHeap ? a < b : a > b;
    }

    async toggleType() {
        const runId = engine.startNewRun();
        try {
            this.isMinHeap = !this.isMinHeap;
            document.getElementById('heap-toggle').textContent = `Switch to ${this.isMinHeap ? 'MAX' : 'MIN'} Heap`;
            this.updateInfo();

            document.getElementById('step-description').textContent = "Rebuilding Heap...";
            for (let i = Math.floor(this.heap.length / 2) - 1; i >= 0; i--) {
                await this.heapifyDown(i, runId);
            }
            document.getElementById('step-description').textContent = "Heap Rebuilt successfully.";

            // Pause after completion
            engine.isPaused = true;
            const playIcon = document.querySelector('#play-pause i');
            if (playIcon) playIcon.className = 'fas fa-play';

        } catch (e) {
            if (e.message === "Animation Cancelled") return;
            throw e;
        }
    }

    reset() {
        this.render(); engine.recordState(this);
        document.getElementById('step-description').textContent = "Heap reset. Ready.";
    }

    async insert() {
        const val = this.getVal();
        if (val === null) return;

        const runId = engine.startNewRun();
        try {
            document.getElementById('heap-val').value = '';

            this.heap.push(val);
            this.render(); engine.recordState(this);
            let current = this.heap.length - 1;
            document.getElementById('step-description').textContent = `Inserted ${val} at index ${current}`;

            d3.select(`#node-${current} circle`).attr("fill", "var(--accent-green)");
            await engine.sleep(runId, this);
            d3.select(`#node-${current} circle`).attr("fill", "var(--bg-card)");

            await this.heapifyUp(current, runId);

            // Pause after completion
            engine.isPaused = true;
            const playIcon = document.querySelector('#play-pause i');
            if (playIcon) playIcon.className = 'fas fa-play';

        } catch (e) {
            if (e.message === "Animation Cancelled") return;
            throw e;
        }
    }

    async heapifyUp(index, runId) {
        let parent = Math.floor((index - 1) / 2);
        while (index > 0 && this.compare(this.heap[index], this.heap[parent])) {
            document.getElementById('step-description').textContent = `Swapping ${this.heap[index]} (idx ${index}) with parent ${this.heap[parent]} (idx ${parent})`;

            d3.select(`#node-${index} circle`).transition().duration(200).attr("fill", "var(--accent-yellow)");
            d3.select(`#node-${parent} circle`).transition().duration(200).attr("fill", "var(--accent-yellow)");
            await engine.sleep(runId, this);

            let temp = this.heap[index];
            this.heap[index] = this.heap[parent];
            this.heap[parent] = temp;

            this.render(); engine.recordState(this);
            d3.select(`#node-${index} circle`).attr("fill", "var(--accent-red)");
            d3.select(`#node-${parent} circle`).attr("fill", "var(--accent-green)");
            await engine.sleep(runId, this);

            d3.select(`#node-${index} circle`).attr("fill", "var(--bg-card)");
            d3.select(`#node-${parent} circle`).attr("fill", "var(--bg-card)");

            index = parent;
            parent = Math.floor((index - 1) / 2);
        }
        document.getElementById('step-description').textContent = "HeapifyUp Complete.";
    }

    async extract() {
        if (this.heap.length === 0) return;

        const runId = engine.startNewRun();
        try {
            let rootVal = this.heap[0];
            document.getElementById('step-description').textContent = `Extracting Root (${rootVal})`;

            d3.select(`#node-0 circle`).transition().duration(300).attr("fill", "var(--accent-red)");
            await engine.sleep(runId, this);

            let last = this.heap.pop();
            if (this.heap.length > 0) {
                this.heap[0] = last;
                this.render(); engine.recordState(this);
                document.getElementById('step-description').textContent = `Replaced root with last element (${last})`;
                d3.select(`#node-0 circle`).transition().duration(200).attr("fill", "var(--accent-green)");
                await engine.sleep(runId, this);
                d3.select(`#node-0 circle`).transition().duration(200).attr("fill", "var(--bg-card)");
                await this.heapifyDown(0, runId);
            } else {
                this.render(); engine.recordState(this);
            }

            // Pause after completion
            engine.isPaused = true;
            const playIcon = document.querySelector('#play-pause i');
            if (playIcon) playIcon.className = 'fas fa-play';

        } catch (e) {
            if (e.message === "Animation Cancelled") return;
            throw e;
        }
    }

    async heapifyDown(index, runId) {
        let extremeIndex = index;
        let left = 2 * index + 1;
        let right = 2 * index + 2;

        if (left < this.heap.length && this.compare(this.heap[left], this.heap[extremeIndex])) {
            extremeIndex = left;
        }
        if (right < this.heap.length && this.compare(this.heap[right], this.heap[extremeIndex])) {
            extremeIndex = right;
        }

        if (extremeIndex !== index) {
            document.getElementById('step-description').textContent = `Swapping ${this.heap[index]} down to index ${extremeIndex}`;

            d3.select(`#node-${index} circle`).transition().duration(200).attr("fill", "var(--accent-yellow)");
            d3.select(`#node-${extremeIndex} circle`).transition().duration(200).attr("fill", "var(--accent-yellow)");
            await engine.sleep(runId, this);

            let temp = this.heap[index];
            this.heap[index] = this.heap[extremeIndex];
            this.heap[extremeIndex] = temp;

            this.render(); engine.recordState(this);
            await engine.sleep(runId, this);

            await this.heapifyDown(extremeIndex, runId);
        } else {
            document.getElementById('step-description').textContent = "HeapifyDown Complete.";
        }
    }
}

