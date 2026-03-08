import { engine } from '../animation-engine.js';

export default class BinarySearchVisualizer {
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
                    <input type="number" id="bs-val" placeholder="e.g. 50">
                </div>
                <div class="input-group">
                    <label>Target</label>
                    <input type="number" id="bs-target" placeholder="e.g. 45">
                </div>
            </div>
            <div class="btn-group">
                <button id="bs-add" class="btn-primary">Add</button>
                <button id="bs-random" class="btn-outline">Randomize</button>
                <button id="bs-run" class="btn-success">Search</button>
            </div>
        `;
        document.getElementById('bs-add').onclick = () => this.addNumber();
        document.getElementById('bs-random').onclick = () => this.randomize();
        document.getElementById('bs-run').onclick = () => this.search();
    }

    async init() {
        this.array = [10, 20, 30, 40, 50, 60, 70, 80]; // Default sorted data
        this.render(); engine.recordState(this);
        this.updateInfo();
    }

    reset() {
        this.resetColors();
        this.render(); engine.recordState(this);
        document.getElementById('step-description').textContent = "Animation reset. Ready to search.";
    }

    addNumber() {
        const val = parseInt(document.getElementById('bs-val').value);
        if (isNaN(val)) { window.showToast("Enter a value", "error"); return; }

        this.array.push(val);
        this.array.sort((a, b) => a - b);
        if (this.array.length > 15) this.array.shift(); // Limit size for visibility

        this.render();
        engine.recordState(this);
        document.getElementById('bs-val').value = '';
        window.showToast("Added and Sorted", "success");
    }

    randomize() {
        const size = 8 + Math.floor(Math.random() * 5);
        this.array = Array.from({ length: size }, () => Math.floor(Math.random() * 90) + 10);
        this.array.sort((a, b) => a - b);
        this.array = [...new Set(this.array)]; // Ensure unique for better visualization

        this.render();
        engine.recordState(this);
        window.showToast("Randomized Sorted Array", "info");
    }

    updateInfo() {
        const expl = document.getElementById('algo-explanation');
        if (expl) expl.textContent = "Binary Search is a fast search algorithm that operates on a SORTED array. It repeatedly divides the search interval in half.";

        const pseudo = document.getElementById('algo-pseudocode');
        if (pseudo) pseudo.innerHTML = `<code>
left = 0, right = n-1
while left <= right:
  mid = floor((left + right) / 2)
  if arr[mid] == target: return mid
  if arr[mid] < target: left = mid + 1
  else: right = mid - 1
return -1
        </code>`;

        const tc = document.getElementById('time-complexity');
        if (tc) tc.textContent = "O(log n)";

        const sc = document.getElementById('space-complexity');
        if (sc) sc.textContent = "O(1)";
    }

    render() {
        engine.clear();
        const startX = engine.width / 2 - (this.array.length * 60) / 2;
        const startY = engine.height / 2;

        this.array.forEach((val, i) => {
            const g = engine.svg.append("g")
                .attr("id", `elem-${i}`)
                .attr("class", "graph-node")
                .attr("transform", `translate(${startX + i * 60}, ${startY})`);

            g.append("rect")
                .attr("width", 50).attr("height", 50)
                .attr("fill", "var(--bg-card)")
                .attr("stroke", "var(--accent-blue)")
                .attr("stroke-width", 2).attr("rx", 5);

            g.append("text").attr("x", 25).attr("y", 25).attr("dy", ".35em").attr("text-anchor", "middle").attr("fill", "var(--text-main)").text(val);
            g.append("text").attr("class", "idx-label").attr("x", 25).attr("y", -10).attr("text-anchor", "middle").attr("fill", "var(--text-dim)").attr("font-size", "12px").text(i);

            // Pointers (initially hidden)
            g.append("text").attr("class", "ptr-label l-ptr").attr("x", 25).attr("y", 70).attr("text-anchor", "middle").attr("fill", "var(--accent-red)").style("opacity", 0).text("L");
            g.append("text").attr("class", "ptr-label r-ptr").attr("x", 25).attr("y", 90).attr("text-anchor", "middle").attr("fill", "var(--accent-blue)").style("opacity", 0).text("R");
            g.append("text").attr("class", "ptr-label m-ptr").attr("x", 25).attr("y", 110).attr("text-anchor", "middle").attr("fill", "var(--accent-yellow)").style("opacity", 0).text("M");
        });
    }

    async resetColors() {
        this.array.forEach((_, i) => {
            d3.select(`#elem-${i} rect`).transition().duration(200).attr("fill", "var(--bg-card)").style("opacity", 1);
            d3.select(`#elem-${i} .l-ptr`).style("opacity", 0);
            d3.select(`#elem-${i} .r-ptr`).style("opacity", 0);
            d3.select(`#elem-${i} .m-ptr`).style("opacity", 0);
        });
    }

    async search() {
        const targetStr = document.getElementById('bs-target').value;
        const target = parseInt(targetStr);
        if (isNaN(target)) { window.showToast("Please enter a valid target", "error"); return; }
        if (this.array.length === 0) { window.showToast("No data to search!", "warning"); return; }

        const runId = engine.startNewRun();
        try {
            await this.resetColors();
            let left = 0;
            let right = this.array.length - 1;

            while (left <= right) {
                d3.selectAll('.l-ptr').style("opacity", 0);
                d3.selectAll('.r-ptr').style("opacity", 0);

                d3.select(`#elem-${left} .l-ptr`).style("opacity", 1);
                d3.select(`#elem-${right} .r-ptr`).style("opacity", 1);

                let mid = Math.floor((left + right) / 2);
                d3.selectAll('.m-ptr').style("opacity", 0);
                d3.select(`#elem-${mid} .m-ptr`).style("opacity", 1);

                d3.select(`#elem-${mid} rect`).transition().duration(300).attr("fill", "var(--accent-yellow)");
                document.getElementById('step-description').textContent = `Calculating Mid: (${left} + ${right})/2 = ${mid}. Checking ${this.array[mid]} == ${target}?`;
                await engine.sleep(runId, this);

                if (this.array[mid] === target) {
                    d3.select(`#elem-${mid} rect`).transition().duration(300).attr("fill", "var(--accent-green)");
                    document.getElementById('step-description').textContent = `Target ${target} found at index ${mid}!`;
                    window.showToast("Target Found!", "success");

                    // Pause after success
                    engine.isPaused = true;
                    const playIcon = document.querySelector('#play-pause i');
                    if (playIcon) playIcon.className = 'fas fa-play';

                    return;
                } else if (this.array[mid] < target) {
                    document.getElementById('step-description').textContent = `${this.array[mid]} < ${target}. Discarding left half.`;
                    for (let i = left; i <= mid; i++) {
                        d3.select(`#elem-${i} rect`).transition().duration(300).style("opacity", 0.3);
                    }
                    left = mid + 1;
                } else {
                    document.getElementById('step-description').textContent = `${this.array[mid]} > ${target}. Discarding right half.`;
                    for (let i = mid; i <= right; i++) {
                        d3.select(`#elem-${i} rect`).transition().duration(300).style("opacity", 0.3);
                    }
                    right = mid - 1;
                }
                d3.select(`#elem-${mid} rect`).transition().duration(300).attr("fill", "var(--bg-card)");
                await engine.sleep(runId, this);
            }

            document.getElementById('step-description').textContent = `Interval exhausted. Target ${target} not in the array.`;
            window.showToast("Target Not Found", "warning");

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

