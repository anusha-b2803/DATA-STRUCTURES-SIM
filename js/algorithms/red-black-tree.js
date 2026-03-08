import { engine } from '../animation-engine.js';
import BSTVisualizer from './bst.js'; // Extend and reuse basic tree structure

class RBNode {
    constructor(val) {
        this.val = val;
        this.left = null;
        this.right = null;
        this.color = "RED"; // New nodes are always RED in LLRB
        this.x = 0;
        this.y = 0;
        this.id = Math.random().toString(36).substr(2, 9);
    }
}

/**
 * Red-Black Tree Visualizer
 * Using Left-Leaning Red-Black (LLRB) approach for cleaner recursive implementation
 */
export default class RBTreeVisualizer extends BSTVisualizer {
    setupControls() {
        const controls = document.getElementById('algo-controls');
        controls.innerHTML = `
            <div class="control-row">
                <div class="input-group">
                    <label>Value</label>
                    <input type="number" id="bst-val" placeholder="e.g. 50">
                </div>
            </div>
            <div class="btn-group">
                <button id="bst-insert" class="btn-primary">Insert R-B (LLRB)</button>
            </div>
        `;
        document.getElementById('bst-insert').onclick = () => this.insertEntry();
    }

    async init() {
        this.root = null;
        this.render(); engine.recordState(this);
        this.updateInfo();
    }

    isRed(node) {
        return node && node.color === "RED";
    }

    async leftRotate(h, runId) {
        let x = h.right;
        h.right = x.left;
        x.left = h;
        x.color = h.color;
        h.color = "RED";
        return x;
    }

    async rightRotate(h, runId) {
        let x = h.left;
        h.left = x.right;
        x.right = h;
        x.color = h.color;
        h.color = "RED";
        return x;
    }

    async flipColors(h, runId) {
        h.color = "RED";
        h.left.color = "BLACK";
        h.right.color = "BLACK";
    }

    updateInfo() {
        const expl = document.getElementById('algo-explanation');
        if (expl) expl.textContent = "A Red-Black tree is a self-balancing BST. This implementation uses the Left-Leaning Red-Black (LLRB) version, which ensures all red links lean left, simplifying the balancing logic.";

        const pseudo = document.getElementById('algo-pseudocode');
        if (pseudo) pseudo.innerHTML = `<code>
Insert recursively:
  If right is RED, left is BLACK: Rotate Left
  If left is RED, left-left is RED: Rotate Right
  If left is RED, right is RED: flipColors
        </code>`;
    }

    render() {
        engine.clear();
        if (!this.root) return;

        const drawEdges = (node) => {
            if (node.left) {
                engine.svg.append("line").attr("class", "graph-edge")
                    .attr("x1", node.x).attr("y1", node.y).attr("x2", node.left.x).attr("y2", node.left.y)
                    .attr("stroke", node.left.color === "RED" ? "var(--accent-red)" : "var(--border-color)")
                    .attr("stroke-width", node.left.color === "RED" ? 4 : 2);
                drawEdges(node.left);
            }
            if (node.right) {
                engine.svg.append("line").attr("class", "graph-edge")
                    .attr("x1", node.x).attr("y1", node.y).attr("x2", node.right.x).attr("y2", node.right.y)
                    .attr("stroke", node.right.color === "RED" ? "var(--accent-red)" : "var(--border-color)")
                    .attr("stroke-width", node.right.color === "RED" ? 4 : 2);
                drawEdges(node.right);
            }
        };
        drawEdges(this.root);

        const drawNodes = (node) => {
            const g = engine.svg.append("g").attr("id", `node-${node.id}`).attr("class", "graph-node").attr("transform", `translate(${node.x}, ${node.y})`);

            g.append("circle")
                .attr("r", 20)
                .attr("fill", node.color === "RED" ? "var(--accent-red)" : "var(--bg-card)")
                .attr("stroke", node.color === "BLACK" ? "var(--text-dim)" : "var(--accent-red)")
                .attr("stroke-width", 3);

            g.append("text").attr("dy", ".35em").attr("text-anchor", "middle")
                .attr("fill", node.color === "RED" ? "#fff" : "var(--text-main)").text(node.val);

            if (node.left) drawNodes(node.left);
            if (node.right) drawNodes(node.right);
        };
        drawNodes(this.root);
    }

    async insertEntry() {
        const val = this.getVal();
        if (val === null) return;

        const runId = engine.startNewRun();
        try {
            document.getElementById('bst-val').value = '';
            document.getElementById('step-description').textContent = `Inserting ${val} into Left-Leaning Red-Black Tree.`;

            this.root = await this._put(this.root, val, runId);
            this.root.color = "BLACK";

            this.calculatePositions();
            this.render();
            engine.recordState(this);
            document.getElementById('step-description').textContent = "Insertion complete.";

            engine.isPaused = true;
            const playIcon = document.querySelector('#play-pause i');
            if (playIcon) playIcon.className = 'fas fa-play';
        } catch (e) {
            if (e.message === "Animation Cancelled") return;
            throw e;
        }
    }

    async _put(h, val, runId) {
        if (!h) return new RBNode(val);

        if (val < h.val) h.left = await this._put(h.left, val, runId);
        else if (val > h.val) h.right = await this._put(h.right, val, runId);
        else return h;

        // Fix up rotations for LLRB
        if (this.isRed(h.right) && !this.isRed(h.left)) {
            document.getElementById('step-description').textContent = `Balancing: Right-leaning RED link at ${h.val}. Rotating Left.`;
            h = await this.leftRotate(h, runId);
            this.calculatePositions(); this.render(); engine.recordState(this); await engine.sleep(runId, this);
        }
        if (this.isRed(h.left) && this.isRed(h.left.left)) {
            document.getElementById('step-description').textContent = `Balancing: Consecutive RED links at ${h.val}. Rotating Right.`;
            h = await this.rightRotate(h, runId);
            this.calculatePositions(); this.render(); engine.recordState(this); await engine.sleep(runId, this);
        }
        if (this.isRed(h.left) && this.isRed(h.right)) {
            document.getElementById('step-description').textContent = `Balancing: Both children RED at ${h.val}. Flipping colors.`;
            await this.flipColors(h, runId);
            this.render(); engine.recordState(this); await engine.sleep(runId, this);
        }

        return h;
    }
}
