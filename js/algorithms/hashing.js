import { engine } from '../animation-engine.js';

export default class HashingVisualizer {
    constructor() {
        this.tableSize = 7;
        this.hashTable = new Array(this.tableSize).fill(null).map(() => []);
        this.collisionType = 'chaining'; // chaining, linear, quadratic
        this.setupControls();
    }

    setupControls() {
        const controls = document.getElementById('algo-controls');
        controls.innerHTML = `
            <div class="control-row">
                <div class="input-group">
                    <label>Value to Hash</label>
                    <input type="number" id="hash-val" placeholder="e.g. 42">
                </div>
                <div class="input-group">
                    <label>Collision Resolution</label>
                    <select id="collision-type" style="padding: 0.6rem; border-radius: 8px; border: 1px solid var(--border-color); background: var(--bg-card); color: var(--text-main);">
                        <option value="chaining">Separate Chaining</option>
                        <option value="linear">Linear Probing</option>
                        <option value="quadratic">Quadratic Probing</option>
                    </select>
                </div>
            </div>
            <div class="control-row">
                <div class="input-group">
                    <label>Table Size</label>
                    <input type="number" id="table-size" value="7" min="3" max="15">
                </div>
                <button id="update-size" class="btn-primary" style="margin-top:20px;">Update Size</button>
            </div>
            <div class="btn-group">
                <button id="hash-insert" class="btn-primary">Insert</button>
                <button id="hash-search" class="btn-info">Search</button>
            </div>
        `;

        document.getElementById('hash-insert').onclick = () => this.insertVal();
        document.getElementById('hash-search').onclick = () => this.searchVal();

        document.getElementById('update-size').onclick = () => {
            const newSize = parseInt(document.getElementById('table-size').value);
            if (isNaN(newSize) || newSize < 3 || newSize > 15) {
                window.showToast("Size must be between 3 and 15", "warning");
                return;
            }
            this.tableSize = newSize;
            this.hashTable = new Array(this.tableSize).fill(null).map(() => []);
            engine.setCanvasHeight(this.tableSize * 50 + 100); // Set height before rendering
            engine.recordState(this);
            this.render();
            window.showToast(`Table resized to ${newSize}`, "success");
        };

        document.getElementById('collision-type').addEventListener('change', (e) => {
            this.collisionType = e.target.value;
            this.hashTable = new Array(this.tableSize).fill(null).map(() => []);
            engine.setCanvasHeight(this.tableSize * 50 + 100);
            engine.clear();
            this.render(); engine.recordState(this);
            this.updateInfo();
            window.showToast("Hash Table Reset", "info");
        });
    }

    async init() {
        this.hashTable = new Array(this.tableSize).fill(null).map(() => []);
        engine.setCanvasHeight(this.tableSize * 50 + 100);
        this.render(); engine.recordState(this);
        this.updateInfo();
    }

    reset() {
        this.render(); engine.recordState(this);
        document.getElementById('step-description').textContent = "Hash table reset. Ready.";
    }

    updateInfo() {
        const typeNames = {
            'chaining': "Separate Chaining",
            'linear': "Linear Probing",
            'quadratic': "Quadratic Probing"
        };
        const expl = document.getElementById('algo-explanation');
        if (expl) expl.textContent = `A Hash Table maps keys to values using a Hash Function. Current collision resolution method is ${typeNames[this.collisionType]}.`;

        const tc = document.getElementById('time-complexity');
        if (tc) tc.textContent = "O(1) average, O(n) worst";

        const sc = document.getElementById('space-complexity');
        if (sc) sc.textContent = "O(n)";

        const pseudoFiles = {
            'chaining': `Key = Hash(Val)\nHashTable[Key].append(Val)`,
            'linear': `Key = Hash(Val)\nWhile Slot Taken:\n  Key = (Key + 1) % Size\nArray[Key] = Val`,
            'quadratic': `Key = Hash(Val), i = 1\nWhile Slot Taken:\n  Key = (Hash(Val) + i²) % Size\n  i++\nArray[Key] = Val`
        };

        const pseudo = document.getElementById('algo-pseudocode');
        if (pseudo) pseudo.innerHTML = `<pre style="background:transparent; color: var(--text-dim); font-family: inherit;">${pseudoFiles[this.collisionType]}</pre>`;
    }

    render() {
        engine.clear();

        // Draw the main Array / Buckets
        const itemHeight = 50;
        const totalHeight = this.tableSize * itemHeight;
        const startX = engine.width / 2 - 200;
        const startY = Math.max(50, (engine.height - totalHeight) / 2);

        for (let i = 0; i < this.tableSize; i++) {
            const row = engine.svg.append("g").attr("id", `slot-${i}`).attr("transform", `translate(${startX}, ${startY + i * 50})`);

            // Index Label
            row.append("text").attr("x", -20).attr("y", 25).attr("text-anchor", "end").attr("fill", "var(--text-dim)").text(i);

            // Main Bucket Rect
            row.append("rect")
                .attr("class", "bucket")
                .attr("width", 80).attr("height", 40)
                .attr("fill", "var(--bg-card)")
                .attr("stroke", "var(--border-color)")
                .attr("stroke-width", 2);

            if (this.collisionType === 'chaining') {
                // Render List
                this.hashTable[i].forEach((val, cIdx) => {
                    const nodeX = 100 + cIdx * 60;

                    // Link
                    if (cIdx === 0) {
                        row.append("line").attr("x1", 80).attr("y1", 20).attr("x2", 100).attr("y2", 20).attr("stroke", "var(--text-dim)").attr("stroke-width", 2);
                    } else {
                        row.append("line").attr("x1", nodeX - 10).attr("y1", 20).attr("x2", nodeX).attr("y2", 20).attr("stroke", "var(--text-dim)").attr("stroke-width", 2);
                    }

                    const cell = row.append("g").attr("class", `chain-node idx-${i}`);
                    cell.append("rect").attr("x", nodeX).attr("y", 0).attr("width", 50).attr("height", 40).attr("fill", "var(--bg-panel)").attr("stroke", "var(--accent-blue)").attr("rx", 3);
                    cell.append("text").attr("x", nodeX + 25).attr("y", 25).attr("text-anchor", "middle").attr("fill", "var(--text-main)").text(val);
                });
            } else {
                if (this.hashTable[i].length > 0) {
                    row.append("text").attr("x", 40).attr("y", 25).attr("text-anchor", "middle").attr("fill", "var(--accent-blue)").attr("font-weight", "bold").text(this.hashTable[i][0]);
                }
            }
        }
    }

    hashFunc(val) {
        return val % this.tableSize;
    }

    getVal() {
        const v = parseInt(document.getElementById('hash-val').value);
        if (isNaN(v)) { window.showToast("Please enter a valid value", "error"); return null; }
        return v;
    }

    async highlightSlot(index, color) {
        d3.select(`#slot-${index} .bucket`)
            .transition().duration(200)
            .attr("stroke", color).attr("stroke-width", 4);
    }

    async resetSlotHighlight(index) {
        d3.select(`#slot-${index} .bucket`)
            .transition().duration(200)
            .attr("stroke", "var(--border-color)").attr("stroke-width", 2);
    }

    async insertVal() {
        const val = this.getVal();
        if (val === null) return;

        const runId = engine.startNewRun();
        try {
            document.getElementById('hash-val').value = '';

            let hashIdx = this.hashFunc(val);
            document.getElementById('step-description').textContent = `Hash(${val}) = ${val} % ${this.tableSize} = ${hashIdx}`;

            await this.highlightSlot(hashIdx, "var(--accent-yellow)");
            await engine.sleep(runId, this);

            if (this.collisionType === 'chaining') {
                this.hashTable[hashIdx].push(val);
                document.getElementById('step-description').textContent = `Appending ${val} to Linked List at Slot ${hashIdx}`;
                this.render(); engine.recordState(this);
                await engine.sleep(runId, this);
                this.highlightSlot(hashIdx, "var(--accent-green)");

            } else {
                let i = 0;
                let currentIdx = hashIdx;

                while (this.hashTable[currentIdx].length > 0) {
                    document.getElementById('step-description').textContent = `Collision at slot ${currentIdx} (Holds ${this.hashTable[currentIdx][0]})`;
                    await engine.sleep(runId, this);
                    await this.highlightSlot(currentIdx, "var(--accent-red)");
                    await engine.sleep(runId, this);
                    await this.resetSlotHighlight(currentIdx);

                    i++;
                    if (this.collisionType === 'linear') {
                        currentIdx = (hashIdx + i) % this.tableSize;
                        document.getElementById('step-description').textContent = `Linear Probing: (${hashIdx} + ${i}) % ${this.tableSize} = ${currentIdx}`;
                    } else if (this.collisionType === 'quadratic') {
                        currentIdx = (hashIdx + i * i) % this.tableSize;
                        document.getElementById('step-description').textContent = `Quadratic Probing: (${hashIdx} + ${i}²) % ${this.tableSize} = ${currentIdx}`;
                    }

                    if (i >= this.tableSize) {
                        window.showToast("Hash Table Full!", "error");
                        document.getElementById('step-description').textContent = `Table is full. Cannot insert ${val}.`;
                        return;
                    }

                    await this.highlightSlot(currentIdx, "var(--accent-yellow)");
                }

                document.getElementById('step-description').textContent = `Empty slot found at ${currentIdx}. Inserting ${val}.`;
                this.hashTable[currentIdx].push(val);
                this.render(); engine.recordState(this);
                await engine.sleep(runId, this);
                await this.highlightSlot(currentIdx, "var(--accent-green)");
            }

            await engine.sleep(runId, this);
            this.render(); engine.recordState(this);

            // Pause after completion
            engine.isPaused = true;
            const playIcon = document.querySelector('#play-pause i');
            if (playIcon) playIcon.className = 'fas fa-play';

        } catch (e) {
            if (e.message === "Animation Cancelled") return;
            throw e;
        }
    }

    async searchVal() {
        const val = this.getVal();
        if (val === null) return;

        const runId = engine.startNewRun();
        try {
            document.getElementById('hash-val').value = '';

            let hashIdx = this.hashFunc(val);
            document.getElementById('step-description').textContent = `Search Hash(${val}) = ${hashIdx}`;

            if (this.collisionType === 'chaining') {
                await this.highlightSlot(hashIdx, "var(--accent-yellow)");
                const bucket = this.hashTable[hashIdx];
                for (let i = 0; i < bucket.length; i++) {
                    if (bucket[i] === val) {
                        document.getElementById('step-description').textContent = `Value ${val} found in bucket!`;
                        window.showToast("Found", "success");
                        this.render(); engine.recordState(this);

                        // Pause after completion
                        engine.isPaused = true;
                        const playIcon = document.querySelector('#play-pause i');
                        if (playIcon) playIcon.className = 'fas fa-play';

                        return;
                    }
                }
                document.getElementById('step-description').textContent = `Value ${val} not in bucket.`;
                window.showToast("Not Found", "error");
            } else {
                let i = 0;
                let currentIdx = hashIdx;

                while (this.hashTable[currentIdx].length > 0) {
                    await this.highlightSlot(currentIdx, "var(--accent-yellow)");
                    await engine.sleep(runId, this);
                    if (this.hashTable[currentIdx][0] === val) {
                        document.getElementById('step-description').textContent = `Value ${val} found at slot ${currentIdx}`;
                        await this.highlightSlot(currentIdx, "var(--accent-green)");
                        window.showToast("Found", "success");
                        await engine.sleep(runId, this);
                        this.render(); engine.recordState(this);

                        // Pause after completion
                        engine.isPaused = true;
                        const playIcon = document.querySelector('#play-pause i');
                        if (playIcon) playIcon.className = 'fas fa-play';

                        return;
                    }
                    await this.highlightSlot(currentIdx, "var(--border-color)");
                    i++;
                    if (this.collisionType === 'linear') currentIdx = (hashIdx + i) % this.tableSize;
                    else currentIdx = (hashIdx + i * i) % this.tableSize;

                    if (i >= this.tableSize) break;
                }
                document.getElementById('step-description').textContent = `Reached empty slot or cycled. ${val} not found.`;
                window.showToast("Not Found", "error");
            }
            this.render(); engine.recordState(this);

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

