import { engine } from '../animation-engine.js';

class TrieNode {
    constructor(char) {
        this.char = char;
        this.children = new Map(); // char -> TrieNode
        this.isEndOfWord = false;
        this.x = 0;
        this.y = 0;
        this.id = Math.random().toString(36).substr(2, 9);
    }
}

export default class TrieVisualizer {
    constructor() {
        this.root = new TrieNode('*');
        this.setupControls();
    }

    setupControls() {
        const controls = document.getElementById('algo-controls');
        controls.innerHTML = `
            <div class="control-row">
                <div class="input-group">
                    <label>Word</label>
                    <input type="text" id="trie-word" placeholder="e.g. CAT">
                </div>
            </div>
            <div class="btn-group">
                <button id="trie-insert" class="btn-primary">Insert Word</button>
                <button id="trie-search" class="btn-info">Search Word</button>
            </div>
        `;

        document.getElementById('trie-insert').onclick = () => this.insertWord();
        document.getElementById('trie-search').onclick = () => this.searchWord();
    }

    async init() {
        this.root = new TrieNode('*');
        this.calculatePositions();
        this.render(); engine.recordState(this);
        this.updateInfo();
    }

    updateInfo() {
        const expl = document.getElementById('algo-explanation');
        if (expl) expl.textContent = "A Trie (Prefix Tree) is an advanced tree data structure that is very efficient for information retrieval, especially string searches.";

        const pseudo = document.getElementById('algo-pseudocode');
        if (pseudo) pseudo.innerHTML = `<code>
Insert(Word):
  curr = Root
  For char in Word:
    If char not in curr.children:
      curr.children[char] = newNode()
    curr = curr.children[char]
  curr.isEndOfWord = true
        </code>`;

        const tc = document.getElementById('time-complexity');
        if (tc) tc.textContent = "Time: O(L) where L is Word Length";

        const sc = document.getElementById('space-complexity');
        if (sc) sc.textContent = "Space: O(ALPHABET_SIZE * L * N)";
    }

    calculatePositions() {
        let leafCount = 0;
        const traverseObj = (node, depth) => {
            if (node.children.size === 0) {
                node.x = leafCount * 60;
                leafCount++;
                node.y = depth * 80 + 50;
                return node.x;
            }
            let childXSum = 0;
            for (let [char, child] of node.children.entries()) {
                childXSum += traverseObj(child, depth + 1);
            }
            node.x = childXSum / node.children.size;
            node.y = depth * 80 + 50;
            return node.x;
        };
        traverseObj(this.root, 0);

        // Center whole tree
        const centerOffset = engine.width / 2 - (this.root.x);
        const shiftX = (node) => {
            node.x += centerOffset;
            for (let child of node.children.values()) shiftX(child);
        };
        shiftX(this.root);
    }

    render() {
        engine.clear();

        const drawEdges = (node) => {
            for (let child of node.children.values()) {
                engine.svg.append("line")
                    .attr("class", "graph-edge")
                    .attr("x1", node.x).attr("y1", node.y)
                    .attr("x2", child.x).attr("y2", child.y)
                    .attr("stroke", "var(--border-color)")
                    .attr("stroke-width", 2);
                drawEdges(child);
            }
        };
        drawEdges(this.root);

        const drawNodes = (node) => {
            const g = engine.svg.append("g")
                .attr("id", `node-${node.id}`)
                .attr("class", "graph-node")
                .attr("transform", `translate(${node.x}, ${node.y})`);

            g.append("circle")
                .attr("r", 20)
                .attr("fill", node.isEndOfWord ? "var(--accent-green)" : "var(--bg-card)")
                .attr("stroke", "var(--accent-blue)")
                .attr("stroke-width", 2);

            g.append("text")
                .attr("dy", ".35em")
                .attr("text-anchor", "middle")
                .attr("fill", "var(--text-main)")
                .text(node.char);

            for (let child of node.children.values()) drawNodes(child);
        };
        drawNodes(this.root);
    }

    getWord() {
        const w = document.getElementById('trie-word').value.toUpperCase().trim();
        if (!w) { window.showToast("Enter a word", "error"); return null; }
        return w;
    }

    async insertWord() {
        const word = this.getWord();
        if (!word) return;

        const runId = engine.startNewRun();
        try {
            document.getElementById('trie-word').value = '';

            let curr = this.root;
            d3.select(`#node-${curr.id} circle`).transition().duration(200).attr("stroke", "var(--accent-yellow)").attr("stroke-width", 4);

            for (let char of word) {
                document.getElementById('step-description').textContent = `Looking for char '${char}' in children of '${curr.char}'`;
                await engine.sleep(runId, this);

                if (!curr.children.has(char)) {
                    curr.children.set(char, new TrieNode(char));
                    document.getElementById('step-description').textContent = `Character '${char}' not found. Creating new branch.`;

                    this.calculatePositions();
                    this.render(); engine.recordState(this);
                }
                d3.select(`#node-${curr.id} circle`).transition().duration(200).attr("stroke", "var(--accent-blue)").attr("stroke-width", 2);
                curr = curr.children.get(char);
                d3.select(`#node-${curr.id} circle`).transition().duration(200).attr("stroke", "var(--accent-yellow)").attr("stroke-width", 4);
            }

            curr.isEndOfWord = true;
            document.getElementById('step-description').textContent = `Word "${word}" inserted. Marking '${curr.char}' as End of Word.`;
            d3.select(`#node-${curr.id} circle`).transition().duration(400).attr("fill", "var(--accent-green)").attr("stroke", "var(--accent-blue)").attr("stroke-width", 2);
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

    async searchWord() {
        const word = this.getWord();
        if (!word) return;

        const runId = engine.startNewRun();
        try {
            document.getElementById('trie-word').value = '';

            let curr = this.root;
            d3.select(`#node-${curr.id} circle`).transition().duration(200).attr("stroke", "var(--accent-yellow)").attr("stroke-width", 4);

            for (let char of word) {
                document.getElementById('step-description').textContent = `Searching for '${char}'...`;
                await engine.sleep(runId, this);

                if (!curr.children.has(char)) {
                    d3.select(`#node-${curr.id} circle`).transition().duration(300).attr("fill", "var(--accent-red)");
                    document.getElementById('step-description').textContent = `No path for '${char}'. Word NOT FOUND.`;
                    window.showToast("Word not found", "error");

                    // Pause after completion
                    engine.isPaused = true;
                    const playIcon = document.querySelector('#play-pause i');
                    if (playIcon) playIcon.className = 'fas fa-play';

                    return;
                }
                d3.select(`#node-${curr.id} circle`).transition().duration(200).attr("stroke", "var(--accent-blue)").attr("stroke-width", 2);
                curr = curr.children.get(char);
                d3.select(`#node-${curr.id} circle`).transition().duration(200).attr("stroke", "var(--accent-yellow)").attr("stroke-width", 4);
            }

            await engine.sleep(runId, this);
            if (curr.isEndOfWord) {
                document.getElementById('step-description').textContent = `End of Word reached. "${word}" FOUND.`;
                d3.select(`#node-${curr.id} circle`).attr("stroke", "var(--accent-blue)").attr("stroke-width", 2).transition().duration(300).attr("fill", "var(--accent-yellow)");
                window.showToast("Word Found!", "success");
            } else {
                document.getElementById('step-description').textContent = `Path valid but NOT End of Word. "${word}" is only a prefix.`;
                window.showToast("Prefix only. Word not complete.", "warning");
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

    reset() {
        this.render(); engine.recordState(this);
        document.getElementById('step-description').textContent = "Trie reset. Ready.";
    }
}

