import { engine } from '../animation-engine.js';

export default class LinkedListVisualizer {
    constructor() {
        this.list = [];
        this.setupControls();
    }

    setupControls() {
        const controls = document.getElementById('algo-controls');
        controls.innerHTML = `
            <div class="control-row">
                <div class="input-group">
                    <label>Value</label>
                    <input type="number" id="ll-val" placeholder="e.g. 50">
                </div>
                <div class="input-group">
                    <label>Index</label>
                    <input type="number" id="ll-idx" placeholder="e.g. 2">
                </div>
            </div>
            <div class="btn-group">
                <button id="ll-head" class="btn-primary">Insert Head</button>
                <button id="ll-tail" class="btn-primary">Insert Tail</button>
                <button id="ll-pos" class="btn-outline">Insert Pos</button>
            </div>
            <br/>
            <div class="btn-group">
                <button id="ll-del-head" class="btn-danger">Delete Head</button>
                <button id="ll-del-pos" class="btn-danger-outline">Delete Pos</button>
            </div>
        `;

        document.getElementById('ll-head').onclick = () => this.insertHead();
        document.getElementById('ll-tail').onclick = () => this.insertTail();
        document.getElementById('ll-pos').onclick = () => this.insertPos();
        document.getElementById('ll-del-head').onclick = () => this.deleteHead();
        document.getElementById('ll-del-pos').onclick = () => this.deletePos();
    }

    async init() {
        this.list = [];
        this.render(); engine.recordState(this);
        this.updateInfo();
    }

    reset() {
        this.render(); engine.recordState(this);
        document.getElementById('step-description').textContent = "Linked List reset. Ready.";
    }

    updateInfo() {
        const expl = document.getElementById('algo-explanation');
        if (expl) expl.textContent = "A singly linked list where each node contains data and a pointer (reference) to the next node in the sequence.";

        const pseudo = document.getElementById('algo-pseudocode');
        if (pseudo) pseudo.innerHTML = `<code>
Insert Head:
  newNode.next = head
  head = newNode
Insert Tail:
  curr = head
  while curr.next: curr = curr.next
  curr.next = newNode
        </code>`;

        const tc = document.getElementById('time-complexity');
        if (tc) tc.textContent = "O(1) head, O(n) pos/tail";

        const sc = document.getElementById('space-complexity');
        if (sc) sc.textContent = "O(n)";
    }

    render() {
        engine.clear();
        const startX = engine.width / 2 - (this.list.length * 100) / 2;
        const startY = engine.height / 2;

        // Render Head Pointer
        if (this.list.length > 0) {
            engine.svg.append("text").attr("x", startX - 40).attr("y", startY + 25).attr("fill", "var(--accent-yellow)").text("HEAD");
            engine.svg.append("line").attr("x1", startX - 10).attr("y1", startY + 20).attr("x2", startX - 2).attr("y2", startY + 20).attr("stroke", "var(--accent-yellow)").attr("stroke-width", 2).attr("marker-end", "url(#arrowhead)");
        }

        // Define arrowhead
        if (!document.getElementById('arrowhead')) {
            engine.svg.append("defs").append("marker")
                .attr("id", "arrowhead")
                .attr("viewBox", "0 -5 10 10").attr("refX", 8).attr("refY", 0)
                .attr("orient", "auto").attr("markerWidth", 6).attr("markerHeight", 6)
                .append("path").attr("d", "M 0,-5 L 10,0 L 0,5").attr("fill", "var(--text-main)");
        }

        this.list.forEach((val, i) => {
            const g = engine.svg.append("g")
                .attr("id", `node-${i}`)
                .attr("class", "graph-node")
                .attr("transform", `translate(${startX + i * 100}, ${startY})`);

            // Node box
            g.append("rect")
                .attr("width", 50)
                .attr("height", 40)
                .attr("fill", "var(--bg-card)")
                .attr("stroke", "var(--accent-blue)")
                .attr("stroke-width", 2);

            // Pointer box
            g.append("rect")
                .attr("width", 20)
                .attr("height", 40)
                .attr("x", 50)
                .attr("fill", "var(--bg-panel)")
                .attr("stroke", "var(--border-color)")
                .attr("stroke-width", 2);

            g.append("text")
                .attr("x", 25)
                .attr("y", 20)
                .attr("dy", ".35em")
                .attr("text-anchor", "middle")
                .attr("fill", "var(--text-main)")
                .text(val);

            // Draw pointer arrow to next
            if (i < this.list.length - 1) {
                g.append("line")
                    .attr("class", "ptr-line")
                    .attr("x1", 60).attr("y1", 20)
                    .attr("x2", 100).attr("y2", 20)
                    .attr("stroke", "var(--text-main)")
                    .attr("stroke-width", 2)
                    .attr("marker-end", "url(#arrowhead)");
            } else {
                g.append("text").attr("x", 60).attr("y", 25).attr("font-size", "10px").attr("fill", "var(--text-dim)").text("null");
            }
        });
    }

    getVal() {
        const v = parseInt(document.getElementById('ll-val').value);
        if (isNaN(v)) { window.showToast("Please enter a valid value", "error"); return null; }
        return v;
    }

    getIdx() {
        const i = parseInt(document.getElementById('ll-idx').value);
        if (isNaN(i)) { window.showToast("Please enter a valid index", "error"); return null; }
        return i;
    }

    clearInputs() {
        document.getElementById('ll-val').value = '';
        document.getElementById('ll-idx').value = '';
    }

    async insertHead() {
        const val = this.getVal();
        if (val === null) return;

        const runId = engine.startNewRun();
        try {
            document.getElementById('step-description').textContent = `Creating new Node(${val}). Prepared to shift...`;

            // 1. Shift existing nodes right
            const transitions = [];
            for (let i = 0; i < this.list.length; i++) {
                const node = d3.select(`#node-${i}`);
                if (!node.empty()) {
                    const currentTransform = node.attr("transform");
                    const [x, y] = currentTransform.match(/-?\d+\.?\d*/g).map(Number);
                    transitions.push(
                        node.transition()
                            .duration(500)
                            .attr("transform", `translate(${x + 100}, ${y})`)
                            .end()
                    );
                }
            }

            if (transitions.length > 0) {
                await Promise.all(transitions);
            }

            // 2. Update logic and render at the new position
            this.list.unshift(val);
            this.render();
            engine.recordState(this);

            // 3. Highlight the new head node
            const newNode = d3.select("#node-0 rect");
            newNode.attr("fill", "var(--accent-green)");
            await engine.sleep(runId, this);
            newNode.transition().duration(400).attr("fill", "var(--bg-card)");
            this.clearInputs();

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

    async insertTail() {
        const val = this.getVal();
        if (val === null) return;

        const runId = engine.startNewRun();
        try {
            document.getElementById('step-description').textContent = `Traversing to the end to insert ${val} at the tail.`;
            for (let i = 0; i < this.list.length; i++) {
                d3.select(`#node-${i} rect`).transition().duration(200).attr("stroke", "var(--accent-yellow)");
                await engine.sleep(runId, this);
                d3.select(`#node-${i} rect`).transition().duration(100).attr("stroke", "var(--accent-blue)");
            }

            this.list.push(val);
            this.render(); engine.recordState(this);
            d3.select(`#node-${this.list.length - 1} rect`).attr("fill", "var(--accent-green)");
            await engine.sleep(runId, this);
            d3.select(`#node-${this.list.length - 1} rect`).transition().duration(400).attr("fill", "var(--bg-card)");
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

    async insertPos() {
        const val = this.getVal();
        const idx = this.getIdx();
        if (val === null || idx === null) return;
        if (idx < 0 || idx > this.list.length) { window.showToast("Index out of bounds", "error"); return; }

        const runId = engine.startNewRun();
        try {
            document.getElementById('step-description').textContent = `Traversing to index ${idx - 1}...`;
            for (let i = 0; i < idx; i++) {
                d3.select(`#node-${i} rect`).transition().duration(200).attr("stroke", "var(--accent-yellow)");
                await engine.sleep(runId, this);
                d3.select(`#node-${i} rect`).transition().duration(100).attr("stroke", "var(--accent-blue)");
            }

            this.list.splice(idx, 0, val);
            this.render(); engine.recordState(this);
            d3.select(`#node-${idx} rect`).attr("fill", "var(--accent-green)");
            await engine.sleep(runId, this);
            d3.select(`#node-${idx} rect`).transition().duration(400).attr("fill", "var(--bg-card)");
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

    async deleteHead() {
        if (this.list.length === 0) return;
        const runId = engine.startNewRun();
        try {
            document.getElementById('step-description').textContent = `Removing HEAD node.`;

            const headNode = d3.select("#node-0");
            headNode.select("rect").transition().duration(300).attr("fill", "var(--accent-red)");
            await headNode.transition()
                .duration(500)
                .attr("transform", `translate(${headNode.attr("transform").split(',')[0].split('(')[1]}, ${engine.height / 2 - 100})`)
                .style("opacity", 0)
                .end();

            this.list.shift();
            this.render();
            engine.recordState(this);

            document.getElementById('step-description').textContent = `HEAD node removed. Others shifted.`;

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

    async deletePos() {
        const idx = this.getIdx();
        if (idx === null || this.list.length === 0) return;
        if (idx < 0 || idx >= this.list.length) { window.showToast("Index out of bounds", "error"); return; }

        const runId = engine.startNewRun();
        try {
            document.getElementById('step-description').textContent = `Traversing to index ${idx - 1} to delete node at ${idx}...`;
            for (let i = 0; i < idx; i++) {
                d3.select(`#node-${i} rect`).transition().duration(200).attr("stroke", "var(--accent-yellow)");
                await engine.sleep(runId, this);
                d3.select(`#node-${i} rect`).transition().duration(100).attr("stroke", "var(--accent-blue)");
            }

            d3.select(`#node-${idx} rect`).transition().duration(300).attr("fill", "var(--accent-red)");
            await engine.sleep(runId, this);

            this.list.splice(idx, 1);
            this.render(); engine.recordState(this);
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

