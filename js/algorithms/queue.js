import { engine } from '../animation-engine.js';

export default class QueueVisualizer {
    constructor() {
        this.queue = [];
        this.setupControls();
    }

    setupControls() {
        const controls = document.getElementById('algo-controls');
        controls.innerHTML = `
            <div class="control-row">
                <div class="input-group">
                    <label>Value</label>
                    <input type="number" id="queue-val" placeholder="e.g. 15">
                </div>
            </div>
            <div class="btn-group">
                <button id="queue-enq" class="btn-primary">Enqueue (Add)</button>
                <button id="queue-deq" class="btn-danger">Dequeue (Remove)</button>
            </div>
        `;

        document.getElementById('queue-enq').onclick = () => this.enqueue();
        document.getElementById('queue-deq').onclick = () => this.dequeue();
    }

    async init() {
        this.queue = []; // start empty
        this.render(); engine.recordState(this);
        this.updateInfo();
    }

    reset() {
        this.render(); engine.recordState(this);
        document.getElementById('step-description').textContent = "Queue reset. Ready.";
    }

    updateInfo() {
        const expl = document.getElementById('algo-explanation');
        if (expl) expl.textContent = "A Queue is a FIFO (First In First Out) data structure. Elements are added at the 'rear' and removed from the 'front'.";

        const pseudo = document.getElementById('algo-pseudocode');
        if (pseudo) pseudo.innerHTML = `<code>
Enqueue (rear): 
  rear++; arr[rear] = value
Dequeue (front): 
  return arr[front]; front++
  // Or shift elements left
        </code>`;

        const tc = document.getElementById('time-complexity');
        if (tc) tc.textContent = "O(1) enqueue/dequeue";

        const sc = document.getElementById('space-complexity');
        if (sc) sc.textContent = "O(n)";
    }

    render() {
        engine.clear();
        const startX = engine.width / 2 - (this.queue.length * 70) / 2;
        const startY = engine.height / 2;

        this.queue.forEach((val, i) => {
            const g = engine.svg.append("g")
                .attr("id", `elem-${i}`)
                .attr("class", "graph-node")
                .attr("transform", `translate(${startX + i * 70}, ${startY})`);

            g.append("rect")
                .attr("width", 60)
                .attr("height", 60)
                .attr("fill", "var(--bg-card)")
                .attr("stroke", "var(--accent-blue)")
                .attr("stroke-width", 2)
                .attr("rx", 5);

            g.append("text")
                .attr("x", 30)
                .attr("y", 30)
                .attr("dy", ".35em")
                .attr("text-anchor", "middle")
                .attr("fill", "var(--text-main)")
                .text(val);

            if (i === 0) {
                g.append("text").attr("y", -10).attr("x", 30).attr("text-anchor", "middle").attr("fill", "var(--accent-yellow)").text("FRONT");
            }
            if (i === this.queue.length - 1) {
                g.append("text").attr("y", 80).attr("x", 30).attr("text-anchor", "middle").attr("fill", "var(--accent-green)").text("REAR");
            }
        });
    }

    getVal() {
        const v = parseInt(document.getElementById('queue-val').value);
        if (isNaN(v)) { window.showToast("Please enter a valid value", "error"); return null; }
        return v;
    }

    clearInputs() {
        document.getElementById('queue-val').value = '';
    }

    async enqueue() {
        const val = this.getVal();
        if (val === null) return;
        if (this.queue.length >= 8) {
            window.showToast("Queue Overflow", "error"); return;
        }

        const runId = engine.startNewRun();
        try {
            document.getElementById('step-description').textContent = `Enqueueing ${val} to the rear.`;

            this.queue.push(val);
            this.render(); engine.recordState(this);

            const newElem = d3.select(`#elem-${this.queue.length - 1} rect`);
            newElem.attr("fill", "var(--accent-green)");
            await engine.sleep(runId, this);
            newElem.transition().duration(300).attr("fill", "var(--bg-card)");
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

    async dequeue() {
        if (this.queue.length === 0) {
            window.showToast("Queue Underflow", "error"); return;
        }

        const runId = engine.startNewRun();
        try {
            document.getElementById('step-description').textContent = `Dequeueing ${this.queue[0]} from the front.`;

            const frontElem = d3.select(`#elem-0`);
            frontElem.select("rect").transition().duration(300).attr("fill", "var(--accent-red)");
            frontElem.transition().duration(400).attr("transform", "translate(-100, 0)").style("opacity", 0);
            await engine.sleep(runId, this);

            this.queue.shift();
            this.render(); engine.recordState(this);
            document.getElementById('step-description').textContent = "Elements shifted forward.";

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

