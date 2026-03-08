import { engine } from '../animation-engine.js';

export default class InfixPostfixVisualizer {
    constructor() {
        this.expression = "";
        this.setupControls();
    }

    setupControls() {
        const controls = document.getElementById('algo-controls');
        controls.innerHTML = `
            <div class="control-row">
                <div class="input-group">
                    <label>Infix Expression</label>
                    <input type="text" id="infix-expr" placeholder="e.g. A+B*C">
                </div>
            </div>
            <div class="btn-group">
                <button id="convert-post" class="btn-primary">To Postfix</button>
                <button id="convert-pre" class="btn-info">To Prefix</button>
            </div>
            <div class="input-group" style="margin-top: 15px; border-top: 1px solid var(--border-color); padding-top: 10px;">
                <label>Result</label>
                <div id="conv-result" style="color: var(--accent-green); font-weight: bold; font-size: 18px; word-break: break-all;"></div>
            </div>
        `;

        document.getElementById('convert-post').onclick = () => this.convertToPostfix();
        document.getElementById('convert-pre').onclick = () => this.convertToPrefix();
    }

    async init() {
        this.expression = "";
        document.getElementById('infix-expr').value = "";
        this.render(); engine.recordState(this);
        this.updateInfo();
    }

    reset() {
        this.render(); engine.recordState(this);
        document.getElementById('step-description').textContent = "Conversion reset. Ready.";
    }

    updateInfo() {
        const expl = document.getElementById('algo-explanation');
        if (expl) expl.textContent = "Converts an Infix expression (e.g. A+B) into Postfix (e.g. AB+) or Prefix (e.g. +AB) notation using a Stack for operators.";

        const pseudo = document.getElementById('algo-pseudocode');
        if (pseudo) pseudo.innerHTML = `<code>
Algorithm to Postfix:
Initialize empty stack, empty result
For each character in expression:
  If operand: append to result
  If '(': push to stack
  If ')': pop from stack to result until '('
  If operator: 
    pop from stack to result while precedence >= current
    push current to stack
Pop remaining from stack to result
        </code>`;

        const tc = document.getElementById('time-complexity');
        if (tc) tc.textContent = "Time: O(n)";

        const sc = document.getElementById('space-complexity');
        if (sc) sc.textContent = "Space: O(n)";
    }

    render() {
        engine.clear();

        // Draw Stack Container
        engine.svg.append("rect")
            .attr("x", 100)
            .attr("y", 100)
            .attr("width", 100)
            .attr("height", 300)
            .attr("fill", "none")
            .attr("stroke", "var(--border-color)")
            .attr("stroke-width", 4)
            .attr("stroke-dasharray", "100, 300, 100, 0"); // Open top

        engine.svg.append("text")
            .attr("x", 150)
            .attr("y", 420)
            .attr("text-anchor", "middle")
            .attr("fill", "var(--text-dim)")
            .text("Operator Stack");

        // Input & Output areas
        engine.svg.append("text").attr("x", 300).attr("y", 150).attr("fill", "var(--text-main)").attr("font-size", "20px").text("Input Symbol: ");
        engine.svg.append("text").attr("id", "current-char", "class", "graph-node").attr("x", 450).attr("y", 150).attr("fill", "var(--accent-blue)").attr("font-size", "24px").attr("font-weight", "bold").text("");

        engine.svg.append("text").attr("x", 300).attr("y", 250).attr("fill", "var(--text-main)").attr("font-size", "20px").text("Output String P: ");
        engine.svg.append("text").attr("id", "output-str", "class", "graph-node").attr("x", 450).attr("y", 250).attr("fill", "var(--accent-green)").attr("font-size", "24px").attr("font-weight", "bold").text("");
    }

    precedence(c) {
        if (c === '^') return 3;
        if (c === '*' || c === '/') return 2;
        if (c === '+' || c === '-') return 1;
        return -1;
    }

    isOperand(c) {
        return /[a-zA-Z0-9]/.test(c);
    }

    async renderStack(stack) {
        d3.selectAll(".stack-elem").remove();
        stack.forEach((c, i) => {
            const g = engine.svg.append("g")
                .attr("class", "stack-elem")
                .attr("transform", `translate(110, ${360 - i * 40})`);

            g.append("rect").attr("width", 80).attr("height", 35).attr("fill", "var(--bg-panel)").attr("stroke", "var(--accent-blue)").attr("rx", 4);
            g.append("text").attr("x", 40).attr("y", 22).attr("text-anchor", "middle").attr("fill", "var(--text-main)").text(c);
        });
    }

    async convertToPostfix() {
        this.expression = document.getElementById('infix-expr').value.replace(/\s+/g, '');
        if (!this.expression) return;

        const runId = engine.startNewRun();
        try {
            document.getElementById('conv-result').textContent = "";
            this.render(); engine.recordState(this);

            let stack = [];
            let result = "";

            for (let i = 0; i < this.expression.length; i++) {
                let c = this.expression[i];
                d3.select("#current-char").text(c);

                if (this.isOperand(c)) {
                    document.getElementById('step-description').textContent = `'${c}' is an operand. Adding to output.`;
                    result += c;
                    d3.select("#output-str").text(result);
                    await engine.sleep(runId, this);
                } else if (c === '(') {
                    document.getElementById('step-description').textContent = `'${c}' is a left parenthesis. Pushing to stack.`;
                    stack.push(c);
                    await this.renderStack(stack);
                    await engine.sleep(runId, this);
                } else if (c === ')') {
                    document.getElementById('step-description').textContent = `'${c}' is a right parenthesis. Popping stack until '('.`;
                    while (stack.length > 0 && stack[stack.length - 1] !== '(') {
                        result += stack.pop();
                        d3.select("#output-str").text(result);
                        await this.renderStack(stack);
                        await engine.sleep(runId, this);
                    }
                    if (stack.length > 0) stack.pop();
                    await this.renderStack(stack);
                    document.getElementById('step-description').textContent = `Popped and discarded '('`;
                    await engine.sleep(runId, this);
                } else {
                    document.getElementById('step-description').textContent = `'${c}' is an operator. Checking precedence.`;
                    while (stack.length > 0 && this.precedence(c) <= this.precedence(stack[stack.length - 1]) && stack[stack.length - 1] !== '(') {
                        let p = stack.pop();
                        document.getElementById('step-description').textContent = `Stack top '${p}' has >= precedence. Popping to output.`;
                        result += p;
                        d3.select("#output-str").text(result);
                        await this.renderStack(stack);
                        await engine.sleep(runId, this);
                    }
                    stack.push(c);
                    document.getElementById('step-description').textContent = `Pushing '${c}' to stack.`;
                    await this.renderStack(stack);
                    await engine.sleep(runId, this);
                }
            }

            document.getElementById('step-description').textContent = `End of expression. Popping remaining operators.`;
            while (stack.length > 0) {
                result += stack.pop();
                d3.select("#output-str").text(result);
                await this.renderStack(stack);
                await engine.sleep(runId, this);
            }

            document.getElementById('step-description').textContent = `Conversion Complete!`;
            document.getElementById('conv-result').textContent = result;
            d3.select("#current-char").text("Done.");

            // Pause after completion
            engine.isPaused = true;
            const playIcon = document.querySelector('#play-pause i');
            if (playIcon) playIcon.className = 'fas fa-play';

        } catch (e) {
            if (e.message === "Animation Cancelled") return;
            throw e;
        }
    }

    async convertToPrefix() {
        this.expression = document.getElementById('infix-expr').value.replace(/\s+/g, '');
        if (!this.expression) return;

        const runId = engine.startNewRun();
        try {
            let reversed = this.expression.split('').reverse().map(c => c === '(' ? ')' : c === ')' ? '(' : c).join('');
            document.getElementById('step-description').textContent = `Prefix Step 1: Reverse string to "${reversed}"`;
            await engine.sleep(runId, this);

            document.getElementById('conv-result').textContent = "";
            this.render(); engine.recordState(this);
            let stack = [];
            let result = "";

            for (let i = 0; i < reversed.length; i++) {
                let c = reversed[i];
                d3.select("#current-char").text(c);

                if (this.isOperand(c)) {
                    result += c;
                    d3.select("#output-str").text(result);
                    await engine.sleep(runId, this);
                } else if (c === '(') {
                    stack.push(c);
                    await this.renderStack(stack);
                    await engine.sleep(runId, this);
                } else if (c === ')') {
                    while (stack.length > 0 && stack[stack.length - 1] !== '(') {
                        result += stack.pop();
                        d3.select("#output-str").text(result);
                        await this.renderStack(stack);
                        await engine.sleep(runId, this);
                    }
                    if (stack.length > 0) stack.pop();
                    await this.renderStack(stack);
                    await engine.sleep(runId, this);
                } else {
                    while (stack.length > 0 && this.precedence(c) < this.precedence(stack[stack.length - 1]) && stack[stack.length - 1] !== '(') {
                        result += stack.pop();
                        d3.select("#output-str").text(result);
                        await this.renderStack(stack);
                        await engine.sleep(runId, this);
                    }
                    stack.push(c);
                    await this.renderStack(stack);
                    await engine.sleep(runId, this);
                }
            }

            while (stack.length > 0) {
                result += stack.pop();
                d3.select("#output-str").text(result);
                await this.renderStack(stack);
                await engine.sleep(runId, this);
            }

            let finalPrefix = result.split('').reverse().join('');
            document.getElementById('step-description').textContent = `Prefix Step 3: Reverse output "${result}" -> "${finalPrefix}"`;
            document.getElementById('conv-result').textContent = finalPrefix;
            d3.select("#output-str").text(finalPrefix);
            d3.select("#current-char").text("Done.");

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

