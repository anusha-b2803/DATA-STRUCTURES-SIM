import { engine } from '../animation-engine.js';

export default class BubbleSortVisualizer {
    constructor() {
        this.array = [];
        this.setupControls();
    }

    setupControls() {
        const controls = document.getElementById('algo-controls');
        controls.innerHTML = `
            <div class="control-row">
                <div class="input-group">
                    <label>Add Number</label>
                    <input type="number" id="arr-val" placeholder="e.g. 15">
                </div>
            </div>
            <div class="btn-group">
                <button id="arr-add" class="btn-primary">Add Element</button>
                <button id="arr-random" class="btn-outline">Randomize</button>
            </div>
            <br>
            <div class="btn-group">
                <button id="arr-sort" class="btn-info">Sort!</button>
            </div>
        `;

        document.getElementById('arr-add').onclick = () => this.addVal();
        document.getElementById('arr-random').onclick = () => this.randomize();
        document.getElementById('arr-sort').onclick = () => this.sort();
    }

    async init() {
        this.array = [];
        this.render(); engine.recordState(this);
        this.updateInfo();
    }

    reset() {
        this.render(); engine.recordState(this);
        document.getElementById('step-description').textContent = "Animation reset. Ready to start.";
    }

    updateInfo() {
        const expl = document.getElementById('algo-explanation');
        if (expl) expl.textContent = "Bubble Sort repeatedly steps through the list, compares adjacent elements and swaps them if they are in the wrong order. The pass is repeated until the list is sorted.";

        const pseudo = document.getElementById('algo-pseudocode');
        if (pseudo) pseudo.innerHTML = `<code>
for i from 0 to n-1:
  for j from 0 to n-i-1:
    if arr[j] > arr[j+1]:
      swap(arr[j], arr[j+1])
        </code>`;

        const tc = document.getElementById('time-complexity');
        if (tc) tc.textContent = "O(n²)";

        const sc = document.getElementById('space-complexity');
        if (sc) sc.textContent = "O(1)";
    }

    randomize() {
        this.array = Array.from({ length: 8 }, () => Math.floor(Math.random() * 100));
        this.render(); engine.recordState(this);
    }

    addVal() {
        const v = parseInt(document.getElementById('arr-val').value);
        if (!isNaN(v)) {
            if (this.array.length >= 12) { window.showToast("Max Elements Reached", "warning"); return; }
            this.array.push(v);
            this.render(); engine.recordState(this);
        }
    }

    render() {
        engine.clear();
        const startX = engine.width / 2 - (this.array.length * 50) / 2;
        const startY = engine.height / 2;

        const maxVal = Math.max(...this.array, 100);

        this.array.forEach((val, i) => {
            const h = (val / maxVal) * 150 + 20; // scale height

            const g = engine.svg.append("g")
                .attr("id", `elem-${val}-${i}`) // ID by val to track elements during swap
                .attr("class", "graph-node array-bar")
                .attr("transform", `translate(${startX + i * 50}, ${startY - h / 2})`);

            g.append("rect")
                .attr("width", 40)
                .attr("height", h)
                .attr("fill", "var(--bg-card)")
                .attr("stroke", "var(--accent-blue)")
                .attr("stroke-width", 2)
                .attr("rx", 4);

            g.append("text").attr("x", 20).attr("y", h + 20).attr("dy", ".35em").attr("text-anchor", "middle").attr("fill", "var(--text-main)").text(val);
        });
    }

    async sort() {
        if (this.array.length === 0) {
            window.showToast("Add some data first!", "warning");
            return;
        }

        const runId = engine.startNewRun();
        try {
            let n = this.array.length;
            let arrObj = this.array.map((val, idx) => ({ val, idx, id: `elem-${val}-${idx}` }));

            const startX = engine.width / 2 - (n * 50) / 2;

            for (let i = 0; i < n - 1; i++) {
                for (let j = 0; j < n - i - 1; j++) {

                    const node1 = d3.select(`#${arrObj[j].id} rect`);
                    const node2 = d3.select(`#${arrObj[j + 1].id} rect`);

                    node1.transition().duration(200).attr("fill", "var(--accent-yellow)");
                    node2.transition().duration(200).attr("fill", "var(--accent-yellow)");
                    document.getElementById('step-description').textContent = `Comparing ${arrObj[j].val} and ${arrObj[j + 1].val}`;
                    await engine.sleep(runId, this);

                    if (arrObj[j].val > arrObj[j + 1].val) {
                        node1.transition().duration(100).attr("fill", "var(--accent-red)");
                        node2.transition().duration(100).attr("fill", "var(--accent-red)");
                        document.getElementById('step-description').textContent = `${arrObj[j].val} > ${arrObj[j + 1].val}. Swapping!`;
                        await engine.sleep(runId, this);

                        // Animate transform swap
                        const g1 = d3.select(`#${arrObj[j].id}`);
                        const g2 = d3.select(`#${arrObj[j + 1].id}`);

                        const p1 = g1.attr("transform");
                        const p2 = g2.attr("transform");

                        const matchX1 = parseFloat(p1.split(',')[0].split('(')[1]);
                        const matchX2 = parseFloat(p2.split(',')[0].split('(')[1]);

                        let newTransform1 = p1.replace(matchX1, matchX2);
                        let newTransform2 = p2.replace(matchX2, matchX1);

                        g1.transition().duration(400).attr("transform", newTransform1);
                        g2.transition().duration(400).attr("transform", newTransform2);
                        await engine.sleep(runId, this);

                        // Swap in array
                        let temp = arrObj[j];
                        arrObj[j] = arrObj[j + 1];
                        arrObj[j + 1] = temp;
                        this.array = arrObj.map(o => o.val);
                    }

                    node1.transition().duration(200).attr("fill", "var(--bg-card)");
                    node2.transition().duration(200).attr("fill", "var(--bg-card)");
                }

                // Mark last as sorted
                d3.select(`#${arrObj[n - i - 1].id} rect`).transition().duration(200).attr("fill", "var(--accent-green)").attr("stroke", "var(--accent-green)");
            }
            d3.select(`#${arrObj[0].id} rect`).transition().duration(200).attr("fill", "var(--accent-green)").attr("stroke", "var(--accent-green)");
            document.getElementById('step-description').textContent = "Array is fully sorted!";

            // Explicitly pause and toggle UI icon after completion
            engine.isPaused = true;
            const playIcon = document.querySelector('#play-pause i');
            if (playIcon) playIcon.className = 'fas fa-play';

        } catch (e) {
            if (e.message === "Animation Cancelled") return;
            throw e;
        }
    }
}

