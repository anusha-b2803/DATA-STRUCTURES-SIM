import { engine } from '../animation-engine.js';

export default class StackVisualizer {
    constructor() {
        this.stack = [];
        this.setupControls();
    }

    setupControls() {
        const controls = document.getElementById('algo-controls');
        controls.innerHTML = `
            <div class="control-row">
                <div class="input-group">
                    <label>Value</label>
                    <input type="number" id="stack-val" placeholder="e.g. 15">
                </div>
            </div>
            <div class="btn-group">
                <button id="stack-push" class="btn-primary">Push (Add)</button>
                <button id="stack-pop" class="btn-danger">Pop (Remove)</button>
                <button id="stack-peek" class="btn-info">Peek (Top)</button>
            </div>
        `;

        document.getElementById('stack-push').onclick = () => this.push();
        document.getElementById('stack-pop').onclick = () => this.pop();
        document.getElementById('stack-peek').onclick = () => this.peek();
    }

    async init() {
        this.stack = []; // start empty
        this.render(); engine.recordState(this);
        this.updateInfo();
    }

    reset() {
        this.render(); engine.recordState(this);
        document.getElementById('step-description').textContent = "Stack reset. Ready.";
    }

    updateInfo() {
        const expl = document.getElementById('algo-explanation');
        if (expl) expl.textContent = "A Stack is a LIFO (Last In First Out) data structure. Elements are added and removed from the 'top' of the stack.";

        const pseudo = document.getElementById('algo-pseudocode');
        if (pseudo) pseudo.innerHTML = `<code>
Push: 
  top++; arr[top] = value
Pop: 
  return arr[top]; top--
Peek:
  return arr[top]
        </code>`;

        const tc = document.getElementById('time-complexity');
        if (tc) tc.textContent = "O(1) push/pop/peek";

        const sc = document.getElementById('space-complexity');
        if (sc) sc.textContent = "O(n)";
    }

    render() {
        engine.clear();
        const startX = engine.width / 2 - 40;
        const startY = engine.height - 100; // Build upwards from bottom

        this.stack.forEach((val, i) => {
            const g = engine.svg.append("g")
                .attr("id", `elem-${i}`)
                .attr("class", "graph-node")
                .attr("transform", `translate(${startX}, ${startY - i * 60})`);

            g.append("rect")
                .attr("width", 80)
                .attr("height", 50)
                .attr("fill", "var(--bg-card)")
                .attr("stroke", "var(--accent-blue)")
                .attr("stroke-width", 2)
                .attr("rx", 4);

            g.append("text")
                .attr("x", 40)
                .attr("y", 25)
                .attr("dy", ".35em")
                .attr("text-anchor", "middle")
                .attr("fill", "var(--text-main)")
                .text(val);

            if (i === this.stack.length - 1) {
                g.append("text")
                    .attr("class", "top-pointer")
                    .attr("x", -40)
                    .attr("y", 25)
                    .attr("text-anchor", "middle")
                    .attr("fill", "var(--accent-yellow)")
                    .attr("font-size", "14px")
                    .attr("font-weight", "bold")
                    .text("TOP →");
            }
        });

        // Base line
        engine.svg.append("line")
            .attr("x1", startX - 20)
            .attr("y1", startY + 55)
            .attr("x2", startX + 100)
            .attr("y2", startY + 55)
            .attr("stroke", "var(--border-color)")
            .attr("stroke-width", 4);
    }

    getVal() {
        const v = parseInt(document.getElementById('stack-val').value);
        if (isNaN(v)) { window.showToast("Please enter a valid value", "error"); return null; }
        return v;
    }

    clearInputs() {
        document.getElementById('stack-val').value = '';
    }

    async push() {
        const val = this.getVal();
        if (val === null) return;
        if (this.stack.length >= 8) {
            window.showToast("Stack Overflow! Cannot push.", "error");
            document.getElementById('step-description').textContent = "Stack Overflow exception!";
            return;
        }

        const runId = engine.startNewRun();
        try {
            document.getElementById('step-description').textContent = `Pushing ${val} to the top of the stack.`;

            this.stack.push(val);
            this.render(); engine.recordState(this);

            const newElem = d3.select(`#elem-${this.stack.length - 1} rect`);
            newElem.attr("fill", "var(--accent-green)").attr("transform", "translate(0, -50)");
            newElem.transition().duration(400).attr("transform", "translate(0,0)");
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

    async pop() {
        if (this.stack.length === 0) {
            window.showToast("Stack Underflow! The element is not at the top.", "error");
            document.getElementById('step-description').textContent = "Stack Underflow exception!";
            return;
        }

        const runId = engine.startNewRun();
        try {
            const topIdx = this.stack.length - 1;
            document.getElementById('step-description').textContent = `Popping ${this.stack[topIdx]} from the top of the stack.`;

            const topElem = d3.select(`#elem-${topIdx}`);
            topElem.select("rect").transition().duration(300).attr("fill", "var(--accent-red)");
            topElem.transition().duration(400).attr("transform", "translate(0, -100)").style("opacity", 0);
            await engine.sleep(runId, this);

            this.stack.pop();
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

    async peek() {
        if (this.stack.length === 0) {
            window.showToast("Stack is Empty", "warning");
            return;
        }

        const topIdx = this.stack.length - 1;
        document.getElementById('step-description').textContent = `Peeking at top element: ${this.stack[topIdx]}`;

        const topElem = d3.select(`#elem-${topIdx} rect`);
        topElem.transition().duration(300).attr("fill", "var(--accent-yellow)");
        await engine.sleep();
        topElem.transition().duration(300).attr("fill", "var(--bg-card)");
    }
}

